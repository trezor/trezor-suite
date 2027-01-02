use btleplug::{
    api::{Central, CentralEvent, CentralState, Manager as _, Peripheral as _},
    platform::{Adapter, Manager, Peripheral, PeripheralId},
};
use dashmap::{DashMap, DashSet};
use futures::StreamExt;
use log::info;
use std::{
    fmt::{self, Debug, Formatter},
    sync::Arc,
};
use tokio::{
    sync::Mutex,
    task::JoinHandle,
    time::{sleep, Duration},
};

use crate::server::{
    device::{DeviceConnectionStatus, TrezorDevice, SERVICE_UUID},
    notification_registry::{NotificationRegistry, RemovedStream},
    scan_coordinator::{
        ConnectError, ConnectionGuard, ScanCoordinator, ScanTurn, SCAN_REQUEST_WAIT,
    },
    types::{
        AbortProcess, AdapterState, ChannelMessage, KnownDevice, NotificationCharacteristic,
        NotificationEvent,
    },
    utils, ConnectionBroadcast,
};

#[derive(Clone)]
pub struct ServicelessDevice {
    update_count: u128,
    timestamp: u128,
}

#[derive(Clone)]
pub struct AdapterManager {
    manager: Manager,
    adapter: Arc<Mutex<Option<Adapter>>>,
    adapter_state: Arc<Mutex<AdapterState>>,
    manager_state: Arc<Mutex<ManagerState>>,
    discovered_id: Arc<DashSet<String>>,
    serviceless_peripherals: Arc<DashMap<String, ServicelessDevice>>,
    serviceless_peripherals_prune_ts: Arc<Mutex<u128>>,
    notification_streams: NotificationRegistry,
    scan: ScanCoordinator<Adapter>,
}

struct ManagerState {
    adapter_loader: Option<JoinHandle<()>>,
    listeners: Vec<ConnectionBroadcast>,
    peripherals: DashMap<String, TrezorDevice>,
    known_peripherals: Vec<KnownDevice>,
}

impl Debug for AdapterManager {
    fn fmt(&self, f: &mut Formatter) -> fmt::Result {
        write!(f, "AdapterManager")
    }
}

#[derive(Debug, thiserror::Error)]
pub enum AdapterError {
    #[error("Adapter missing")]
    AdapterMissing,

    #[error("Adapter disabled")]
    AdapterDisabled,

    #[error("PeripheralNotFound")]
    PeripheralNotFound,

    #[error("PeripheralNotConnected")]
    PeripheralNotConnected,

    #[error("PeripheralCharacteristicNotFound")]
    PeripheralCharacteristicNotFound,

    #[error("PeripheralDiscovered")]
    PeripheralDiscovered,

    #[error("Peripheral create error")]
    PeripheralNotCreated,

    #[error("ClientDisconnected")]
    ClientDisconnected,

    #[error("RadioBusy")]
    RadioBusy,

    #[error("Btleplug error: {0}")]
    BtleplugError(#[from] btleplug::Error),
}

impl AdapterManager {
    pub async fn new() -> Result<Self, AdapterError> {
        let manager = Manager::new().await?;
        let adapter: Arc<Mutex<Option<Adapter>>> = Arc::new(Mutex::new(None));
        let adapter_state = Arc::new(Mutex::new(AdapterState::Unknown));
        let manager_state = Arc::new(Mutex::new(ManagerState {
            adapter_loader: None,
            listeners: Vec::new(),
            peripherals: DashMap::new(),
            known_peripherals: Vec::new(),
        }));

        Ok(Self {
            manager,
            scan: ScanCoordinator::new(adapter.clone(), cfg!(target_os = "linux")),
            adapter,
            adapter_state,
            manager_state,
            discovered_id: Arc::new(DashSet::new()),
            serviceless_peripherals: Arc::new(DashMap::new()),
            serviceless_peripherals_prune_ts: Arc::new(Mutex::new(0)),
            notification_streams: NotificationRegistry::default(),
        })
    }

    /// The turn to start or stop the scan. Fails with `RadioBusy` when it takes
    /// longer than `SCAN_REQUEST_WAIT`.
    pub async fn lock_scan(&self) -> Result<ScanTurn<'_, Adapter>, AdapterError> {
        tokio::time::timeout(SCAN_REQUEST_WAIT, self.scan.turn())
            .await
            .map_err(|_| AdapterError::RadioBusy)
    }

    /// A connection to `device_id`, with the scan that it needs running. Fails with
    /// `RadioBusy` when it has to wait past `deadline`, and with the adapter error
    /// when the scan does not start.
    pub async fn lock_connection(
        &self,
        device_id: &str,
        deadline: tokio::time::Instant,
    ) -> Result<ConnectionGuard<Adapter>, AdapterError> {
        self.scan
            .connect(device_id, deadline)
            .await
            .map_err(|err| match err {
                ConnectError::Timeout => AdapterError::RadioBusy,
                ConnectError::Scan(err) => err.into(),
            })
    }

    // get current adapter or start loader if there is none
    pub async fn get_adapter(&self) -> Result<Option<Adapter>, AdapterError> {
        let adapter_guard = self.adapter.lock().await;
        let adapter = adapter_guard.clone();
        drop(adapter_guard); // unlock for try_init_adapter

        if adapter.is_some() {
            return Ok(adapter);
        }

        // adapter not found yet. start the loader
        let adapter = self.try_init_adapter().await;
        if adapter.is_none() {
            self.start_adapter_loader().await;
        }

        Ok(adapter)
    }

    pub async fn get_adapter_or_die(&self) -> Result<Adapter, AdapterError> {
        match self.adapter.lock().await.clone() {
            Some(adp) => Ok(adp),
            _ => Err(AdapterError::AdapterMissing),
        }
    }

    // called before each method. start adapter loader if necessary
    pub async fn get_powered_adapter_or_die(&self) -> Result<Adapter, AdapterError> {
        self.get_adapter().await?;

        let adapter = self.get_adapter_or_die().await?;
        match self.get_adapter_state().await {
            AdapterState::Enabled => Ok(adapter),
            _ => Err(AdapterError::AdapterDisabled),
        }
    }

    // called from try_init_adapter
    async fn init_adapter(&self, adapter: Adapter) -> Option<Adapter> {
        let state = match adapter.adapter_state().await {
            Ok(state) => state,
            Err(err) => {
                info!("Adapter state error {err:?}");
                return None;
            }
        };
        info!("Adapter found with state {state:?}");

        if state == CentralState::Unknown {
            // The adapter cannot be used and the loader has to retry. btleplug
            // reports `Unknown` when the state cannot be read at all: macOS
            // permissions declined just now (the next call throws
            // "PermissionDenied"), or a windows radio that is neither On nor Off.
            // Every platform must bail out here, not only macOS.
            let reported = if cfg!(target_os = "macos") {
                AdapterState::PermissionDenied
            } else {
                AdapterState::Unknown
            };
            self.update_adapter_state(reported).await;

            return None;
        }

        self.update_adapter_state(AdapterState::from(state.clone()))
            .await;

        // store adapter
        let mut adp = self.adapter.lock().await;
        *adp = Some(adapter.clone());
        drop(adp); // unlock for start_events_stream

        if let Err(err) = self.start_events_stream().await {
            info!("Failed to start_events_stream: {err:?}");

            return None;
        }

        Some(adapter)
    }

    // NOTE: btleplug `manager.adapters()` system specific behavior if CentralState is poweredOff
    // - windows and macos always returns the Adapter object.
    // - windows and macos creates new stateless instance of the Adapter every time manager.adapters() is called
    // - linux if adapter is disabled throws error or returns empty adapters array
    // - linux keeps reference(s) for once initialized adapters
    // - macos method is pending until permission is granted/rejected. does not throw any timeout ever
    // - macos throws specific error if bluetooth permission is denied
    async fn try_init_adapter(&self) -> Option<Adapter> {
        match self.manager.adapters().await {
            Ok(adapters) => match adapters.into_iter().nth(0) {
                Some(adapter) => self.init_adapter(adapter).await,
                None => {
                    self.update_adapter_state(AdapterState::Disabled).await;

                    None
                }
            },
            Err(err) => {
                info!("Adapter error {err:?}");
                match err.to_string().as_str() {
                    "Permission denied" => {
                        // macos: CBManagerAuthorization(2) > PermissionDenied
                        self.update_adapter_state(AdapterState::PermissionDenied)
                            .await;
                    }
                    _ => {
                        self.update_adapter_state(AdapterState::Disabled).await;
                    }
                }

                None
            }
        }
    }

    async fn start_adapter_loader(&self) {
        let mut state = self.manager_state.lock().await;
        // return early if adapter_loader is already set
        if state.adapter_loader.is_some() {
            info!("Adapter loader already running");
            return;
        }

        info!("Adapter loader start");
        // create new thread and try to init the adapter
        let self_ref = self.clone();
        let adapter_loader = tokio::spawn(async move {
            loop {
                info!("Adapter loader waiting...");
                sleep(Duration::from_secs(2)).await;

                // check again, adapter could be assigned from the other thread while we waiting
                let adapter_guard = self_ref.adapter.lock().await;
                let adapter = adapter_guard.is_some();
                drop(adapter_guard); // unlock for try_init_adapter

                if adapter {
                    break;
                }

                if self_ref.try_init_adapter().await.is_some() {
                    break;
                }
            }

            let mut state = self_ref.manager_state.lock().await;
            state.adapter_loader = None;

            info!("Adapter loader end");
        });

        // store thread
        state.adapter_loader = Some(adapter_loader);
    }

    async fn set_adapter_state(&self, value: AdapterState) {
        let mut state = self.adapter_state.lock().await;
        *state = value;
    }

    pub async fn get_adapter_state(&self) -> AdapterState {
        self.adapter_state.lock().await.clone()
    }

    pub async fn set_known_peripherals(&self, value: Vec<KnownDevice>) {
        let mut state = self.manager_state.lock().await;
        state.known_peripherals = value;
    }

    pub async fn clear_serviceless_devices(&self) {
        self.serviceless_peripherals.clear();

        let mut timestamp = self.serviceless_peripherals_prune_ts.lock().await;
        *timestamp = 0;
    }

    async fn is_known_peripheral(&self, id: &str) -> bool {
        let state = self.manager_state.lock().await;

        state.known_peripherals.iter().any(|x| x.id == id)
    }

    async fn add_device(&self, id: &PeripheralId) -> Result<TrezorDevice, AdapterError> {
        let state = self.manager_state.lock().await;
        if state.peripherals.contains_key(&id.to_string()) {
            return Err(AdapterError::PeripheralDiscovered);
        }
        drop(state);

        let peripheral = self.get_peripheral_by_id(id).await?;
        let id = id.to_string();
        let is_known = self.is_known_peripheral(&id).await;
        let device = match TrezorDevice::new(peripheral, is_known).await {
            Ok(device) => device,
            Err(_) => {
                return Err(AdapterError::PeripheralNotCreated);
            }
        };

        let state = self.manager_state.lock().await;
        state.peripherals.insert(device.get_id(), device.clone());
        self.discovered_id.insert(device.get_id());

        Ok(device)
    }

    // verify and clear current state
    // peripherals could be removed manually from the system UI
    async fn prune_devices(&self, device: TrezorDevice) -> Result<Vec<TrezorDevice>, AdapterError> {
        let devices = self.get_devices().await;
        let mut removed: Vec<String> = Vec::new();
        let mut disconnected: Vec<String> = Vec::new();

        let mut state = self.manager_state.lock().await;
        // find peripherals with the same addresses but different ids and remove them
        // see TrezorDevice.[id+address] description
        let device_id = device.get_id();
        let device_address = device.get_address();
        let peripherals = state.peripherals.clone();
        if let Some(outdated) = state
            .peripherals
            .iter()
            .find(|d| d.get_address() == device_address && d.get_id() != device_id)
        {
            let id = outdated.get_id();
            removed.push(id.clone());
            peripherals.remove(&id);
        }

        for device in devices {
            // check if known device still exists on the Adapter
            let id = device.get_id();
            if (self.get_peripheral_or_die(&id).await).is_err() {
                peripherals.remove(&id);
                removed.push(id.clone());
                // check if device was connected
                if let DeviceConnectionStatus::Connected = device.get_connection_status() {
                    let _ = device.disconnect().await;
                    disconnected.push(id);
                }
            }
        }
        state.peripherals = peripherals;
        drop(state); // unlock state for future use

        // notify about each disconnected device
        let devices = self.get_devices().await;
        for id in disconnected.iter() {
            self.dispatch_notification(NotificationEvent::DeviceDisconnected {
                id: id.clone(),
                devices: devices.clone(),
            })
            .await;
        }

        // notify about each removed device
        for id in removed.iter() {
            self.discovered_id.remove(id);
            self.dispatch_notification(NotificationEvent::DeviceRemoved { id: id.clone() })
                .await;
        }

        Ok(devices)
    }

    fn is_discovered(&self, id: &PeripheralId) -> bool {
        self.discovered_id.contains(&id.to_string())
    }

    // get TrezorDevice from AdapterManager or None
    async fn get_device(&self, id: &PeripheralId) -> Option<TrezorDevice> {
        if !self.is_discovered(id) {
            return None;
        }

        let state = self.manager_state.lock().await;
        if let Some(device) = state.peripherals.get(&id.to_string()) {
            return Some(device.clone());
        }

        None
    }

    // get TrezorDevice from AdapterManager or throw error
    pub async fn get_device_or_die(&self, id: String) -> Result<TrezorDevice, AdapterError> {
        let state = self.manager_state.lock().await;
        if let Some(device) = state.peripherals.get(&id) {
            return Ok(device.clone());
        }

        Err(AdapterError::PeripheralNotFound)
    }

    // get Peripheral from btleplug Adapter
    pub async fn get_peripheral_or_die(&self, id: &String) -> Result<Peripheral, AdapterError> {
        let adapter = self.get_adapter_or_die().await?;
        let peripherals = adapter.peripherals().await?;
        peripherals
            .into_iter()
            .find(|peripheral| peripheral.id().to_string() == *id)
            .ok_or(AdapterError::PeripheralNotFound)
    }

    async fn get_peripheral_by_id(&self, id: &PeripheralId) -> Result<Peripheral, AdapterError> {
        let adapter = self.get_adapter_or_die().await?;
        Ok(adapter.peripheral(id).await?)
    }

    // return array of TrezorDevice sorted by discovery_timestamp
    pub async fn get_devices(&self) -> Vec<TrezorDevice> {
        let state = self.manager_state.lock().await;
        let mut devices: Vec<TrezorDevice> = state
            .peripherals
            .iter()
            .map(|entry| entry.value().clone())
            .collect();
        devices.sort_by(|a, b| {
            a.get_discovery_timestamp()
                .cmp(&b.get_discovery_timestamp())
        });

        devices
    }

    async fn add_serviceless_device(
        &self,
        id: &PeripheralId,
        update_count: u128,
    ) -> Result<(), AdapterError> {
        let peripheral = self.get_peripheral_by_id(id).await?;
        if let Ok(Some(props)) = peripheral.properties().await {
            if props.advertisement_name.is_some() {
                let device = ServicelessDevice {
                    update_count,
                    timestamp: utils::get_timestamp(),
                };

                self.serviceless_peripherals
                    .insert(id.to_string(), device.clone());
            }
        }

        Ok(())
    }

    pub async fn update_serviceless_device(
        &self,
        id: &PeripheralId,
        has_trezor_service: bool,
    ) -> Result<(), AdapterError> {
        let id_string = id.to_string();
        let update_count = match self.serviceless_peripherals.remove(&id_string) {
            Some((_, device)) => device.update_count,
            None if has_trezor_service => 0,
            None => return Ok(()),
        };

        if self.is_discovered(id) {
            return Ok(());
        }

        let adapter = self.get_adapter_or_die().await?;
        let peripheral = self.get_peripheral_by_id(id).await?;
        if let Some(_device) = utils::scan_filter(&adapter, id).await {
            if let Ok(_device) = self.add_device(id).await {
                let devices = self.get_devices().await;
                self.dispatch_notification(NotificationEvent::DeviceDiscovered {
                    id: id.to_string(),
                    devices,
                })
                .await;
            }
        } else if update_count < 1000 && peripheral.services().is_empty() {
            let _ = self.add_serviceless_device(id, update_count + 1).await;
        }

        // prune outdated data
        let threshold = 30_000;
        let now = utils::get_timestamp();
        let mut ts = self.serviceless_peripherals_prune_ts.lock().await;
        if now - threshold > *ts {
            let threshold = now - threshold;
            self.serviceless_peripherals
                .retain(|_key, p| p.timestamp >= threshold);
            *ts = now;
        }

        Ok(())
    }

    async fn start_events_stream(&self) -> Result<(), AdapterError> {
        let adapter = self.get_adapter_or_die().await?;
        // linux this will start scanning after adp.events subscription
        // windows + mac will start after actual adapter.start_scan
        let mut events = adapter.events().await?;
        let self_ref = self.clone();
        tokio::spawn(async move {
            while let Some(event) = events.next().await {
                match event {
                    CentralEvent::StateUpdate(state) => {
                        info!("CentralEvent::StateUpdate {state:?}");
                        self_ref
                            .update_adapter_state(AdapterState::from(state))
                            .await;
                    }
                    CentralEvent::DeviceDiscovered(id) => {
                        if let Some(device) = utils::scan_filter(&adapter, &id).await {
                            info!("DeviceDiscovered {id:?} : {device:?}");
                            if let Ok(device) = self_ref.add_device(&id).await {
                                if let Ok(devices) = self_ref.prune_devices(device).await {
                                    self_ref
                                        .dispatch_notification(
                                            NotificationEvent::DeviceDiscovered {
                                                id: id.to_string(),
                                                devices,
                                            },
                                        )
                                        .await;
                                }
                            }
                        } else {
                            let _ = self_ref.add_serviceless_device(&id, 0).await;
                        }
                    }
                    CentralEvent::DeviceUpdated(id) | CentralEvent::RssiUpdate { id, .. } => {
                        if let Some(mut device) = self_ref.get_device(&id).await {
                            let mut emit_update = false;
                            if let Ok(peripheral) = self_ref.get_peripheral_by_id(&id).await {
                                if let Ok(updated) = device.update_properties(peripheral).await {
                                    emit_update = updated;
                                }
                            };

                            if emit_update {
                                info!("DeviceUpdated {id:?} : {device:?}");
                                let devices = self_ref.get_devices().await;
                                self_ref
                                    .dispatch_notification(NotificationEvent::DeviceUpdated {
                                        id: id.to_string(),
                                        devices,
                                    })
                                    .await;
                            }
                        } else {
                            let _ = self_ref.update_serviceless_device(&id, false).await;
                        }
                    }
                    CentralEvent::DeviceDisconnected(id) => {
                        // The BLE subscriptions died with the connection, abort
                        // the notification streams reading from this peripheral.
                        self_ref
                            .close_notification_streams(None, Some(&id.to_string()), None)
                            .await;

                        if let Some(mut device) = self_ref.get_device(&id).await {
                            info!("DeviceDisconnected: {id:?} : {device:?}");

                            self_ref
                                .send_to_listeners(ChannelMessage::Abort(
                                    AbortProcess::DeviceDisconnected(id.to_string()),
                                ))
                                .await;

                            let mut emit_event = false;
                            if let Ok(peripheral) = self_ref.get_peripheral_by_id(&id).await {
                                if let Ok(updated) = device.update_properties(peripheral).await {
                                    emit_event = updated;
                                }
                            }

                            if let DeviceConnectionStatus::Connected =
                                device.get_connection_status()
                            {
                                let _ = device.disconnect().await;
                                emit_event = true;
                            }

                            if emit_event {
                                let devices = self_ref.get_devices().await;
                                self_ref
                                    .dispatch_notification(NotificationEvent::DeviceDisconnected {
                                        id: id.to_string(),
                                        devices,
                                    })
                                    .await;
                            }
                        }
                    }
                    // CentralEvent::DeviceConnected fires up too early. Device may be connected but in pairing process
                    CentralEvent::DeviceConnected(id) => {
                        if let Some(device) = self_ref.get_device(&id).await {
                            info!("DeviceConnected: {id:?} : {device:?}");
                            let should_dispatch = match device.get_connection_status() {
                                // device was connected manually using system UI
                                DeviceConnectionStatus::Disconnected => {
                                    device.set_connection_status(DeviceConnectionStatus::Connected);
                                    true
                                }
                                // already connected when discovered
                                DeviceConnectionStatus::Connected => device.is_paired(),
                                _ => false,
                            };

                            if should_dispatch {
                                let devices = self_ref.get_devices().await;
                                self_ref
                                    .dispatch_notification(NotificationEvent::DeviceConnected {
                                        id: id.to_string(),
                                        devices,
                                    })
                                    .await;
                            }
                        }
                    }
                    CentralEvent::ManufacturerDataAdvertisement {
                        id,
                        manufacturer_data,
                    } => {
                        // log is useful but noisy
                        // info!("ManufacturerDataAdvertisement: {:?} : {:?}", id, manufacturer_data);
                        if let Some(device) = self_ref.get_device(&id).await {
                            let now = utils::get_timestamp();
                            if device.update_manufacturer_data(&manufacturer_data, now) {
                                let devices = self_ref.get_devices().await;
                                self_ref
                                    .dispatch_notification(NotificationEvent::DeviceUpdated {
                                        id: id.to_string(),
                                        devices,
                                    })
                                    .await;
                            }
                        } else {
                            let _ = self_ref.update_serviceless_device(&id, false).await;
                        }
                    }
                    CentralEvent::ServicesAdvertisement { id, services } => {
                        // info!("ServicesAdvertisement: {:?} : {:?}", id, services);
                        let has_trezor_service = services.contains(&SERVICE_UUID);
                        let _ = self_ref
                            .update_serviceless_device(&id, has_trezor_service)
                            .await;
                    }
                    _ => {}
                }
            }
        });

        Ok(())
    }

    pub async fn add_listener(&self, listener: ConnectionBroadcast) {
        let mut state = self.manager_state.lock().await;
        state.listeners.push(listener.clone());
    }

    pub async fn has_listener(&self, listener: &ConnectionBroadcast) -> bool {
        self.manager_state
            .lock()
            .await
            .listeners
            .iter()
            .any(|item| item.same_channel(listener))
    }

    /// Returns the scan cleanup task when this was the last listener. The
    /// cleanup can wait for a connection, so the caller must not await it.
    pub async fn remove_listener(&self, listener: &ConnectionBroadcast) -> Option<JoinHandle<()>> {
        // Unregister the listener before sweeping its streams. A request of
        // this connection still being processed then either registers its
        // stream in time to be swept below, or is rejected by
        // `register_notification_stream`.
        {
            let mut state = self.manager_state.lock().await;
            state.listeners.retain(|item| !item.same_channel(listener));
        }

        // Notification streams forward to this connection only, so they must
        // not outlive it no matter how many other clients stay connected.
        self.close_notification_streams(Some(listener.get_peer()), None, None)
            .await;

        if !self.manager_state.lock().await.listeners.is_empty() {
            return None;
        }

        let manager = self.clone();
        Some(tokio::spawn(async move {
            manager.stop_scan_without_listeners().await;
        }))
    }

    async fn stop_scan_without_listeners(&self) {
        // a start_scan of the last client can still run
        let mut scan = self.scan.turn().await;
        let mut state = self.manager_state.lock().await;
        if !state.listeners.is_empty() {
            return;
        }

        if let Some(adapter_loader) = state.adapter_loader.take() {
            adapter_loader.abort();
        }
        drop(state);

        // Scanning must not outlive the last client, even when the client
        // that originally started it disconnected earlier. A connection that
        // still runs keeps the scan until it ends.
        if self.scan.is_wanted() {
            info!("All clients disconnected, stopping scanning");
        }
        scan.stop().await;
        self.clear_serviceless_devices().await;
    }

    /// Registers a notification stream task owned by `peer`. Returns `false`
    /// when `peer` is not a listener anymore: `remove_listener` unregisters
    /// the listener before it sweeps the registry, so nothing would ever
    /// remove such an entry. The task is aborted and its BLE subscription
    /// released instead.
    pub async fn register_notification_stream(
        &self,
        peer: String,
        device_id: String,
        characteristic: NotificationCharacteristic,
        task: JoinHandle<()>,
    ) -> bool {
        let state = self.manager_state.lock().await;
        let is_listener = state.listeners.iter().any(|item| item.get_peer() == peer);
        // Registered while holding the lock, `remove_listener` must not sweep
        // the registry in between the check and the registration.
        self.notification_streams.register(
            peer.clone(),
            device_id.clone(),
            characteristic.clone(),
            task,
        );
        drop(state);

        if !is_listener {
            info!("Stream of already disconnected client {peer}, closing it");
            self.close_notification_streams(Some(&peer), Some(&device_id), Some(&characteristic))
                .await;
        }

        is_listener
    }

    /// Aborts matching notification stream tasks and releases BLE
    /// subscriptions that lost their last stream. `None` filters match
    /// everything.
    pub async fn close_notification_streams(
        &self,
        peer: Option<&str>,
        device_id: Option<&str>,
        characteristic: Option<&NotificationCharacteristic>,
    ) {
        let removed = self
            .notification_streams
            .remove(peer, device_id, characteristic);

        for stream in removed {
            info!(
                "{} {:?} stream terminated",
                stream.device_id, stream.characteristic
            );
            if stream.unsubscribe {
                self.unsubscribe_characteristic(&stream).await;
            }
        }
    }

    // Best effort BLE-level unsubscribe. The peripheral may already be gone
    // (device disconnected), errors are only logged.
    async fn unsubscribe_characteristic(&self, stream: &RemovedStream) {
        let Ok(peripheral) = self.get_peripheral_or_die(&stream.device_id).await else {
            return;
        };
        if !peripheral.is_connected().await.unwrap_or(false) {
            return;
        }
        // linux: each lookup returns a new Peripheral without resolved services
        if peripheral.characteristics().is_empty() {
            if let Err(err) = peripheral.discover_services().await {
                info!(
                    "Unsubscribe {} discover_services error: {err}",
                    stream.device_id
                );
                return;
            }
        }
        let uuid = stream.characteristic.to_uuid();
        let Some(characteristic) = peripheral
            .characteristics()
            .into_iter()
            .find(|c| c.uuid == uuid)
        else {
            return;
        };
        if let Err(err) = peripheral.unsubscribe(&characteristic).await {
            info!(
                "Unsubscribe {} {:?} error: {err}",
                stream.device_id, stream.characteristic
            );
        }
    }

    async fn update_adapter_state(&self, state: AdapterState) {
        let enabled = matches!(state, AdapterState::Enabled);
        self.set_adapter_state(state).await;
        // The system stops the scan with the adapter. Drop it before the clients
        // get the new state: a client starts the scan again when the adapter is
        // enabled, and that start must not find the old one.
        if self.scan.set_enabled(enabled) {
            info!("Adapter not enabled, the scan stopped");
            self.clear_serviceless_devices().await;
        }
        self.dispatch_adapter_event().await;
    }

    async fn dispatch_adapter_event(&self) {
        let state = self.adapter_state.lock().await.clone();
        self.dispatch_notification(NotificationEvent::AdapterStateChanged { state })
            .await;
    }

    pub async fn dispatch_notification(&self, message: NotificationEvent) {
        self.send_to_listeners(ChannelMessage::Notification(message.clone()))
            .await;
    }

    // send to all registered peers
    pub async fn send_to_listeners(&self, message: ChannelMessage) {
        // info!("send_to_listeners: {:?}", message.clone());
        let state = self.manager_state.lock().await;
        let listeners = state.listeners.clone();
        drop(state);

        for listener in &listeners {
            listener.send(message.clone());
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicBool, Ordering};

    // Sets the flag when the task future is dropped, i.e. when it was aborted.
    struct SetOnDrop(Arc<AtomicBool>);
    impl Drop for SetOnDrop {
        fn drop(&mut self) {
            self.0.store(true, Ordering::SeqCst);
        }
    }

    fn pending_stream_task(aborted: Arc<AtomicBool>) -> JoinHandle<()> {
        // The guard is captured by the future itself, so it is dropped even
        // when the task is aborted before its first poll.
        let guard = SetOnDrop(aborted);
        tokio::spawn(async move {
            let _guard = guard;
            std::future::pending::<()>().await;
        })
    }

    // Finding 2 of https://github.com/trezor/trezor-suite/issues/31948:
    // a disconnecting client must not leave its notification stream task
    // alive just because another client is still connected.
    #[tokio::test]
    async fn remove_listener_aborts_streams_of_disconnected_client_only() {
        let manager = AdapterManager::new().await.expect("manager");
        let client_a = ConnectionBroadcast::new("a".to_string()).expect("broadcast");
        let client_b = ConnectionBroadcast::new("b".to_string()).expect("broadcast");
        manager.add_listener(client_a.clone()).await;
        manager.add_listener(client_b.clone()).await;

        let aborted_a = Arc::new(AtomicBool::new(false));
        let aborted_b = Arc::new(AtomicBool::new(false));
        manager
            .register_notification_stream(
                "a".to_string(),
                "dev1".to_string(),
                NotificationCharacteristic::Read,
                pending_stream_task(aborted_a.clone()),
            )
            .await;
        manager
            .register_notification_stream(
                "b".to_string(),
                "dev1".to_string(),
                NotificationCharacteristic::Read,
                pending_stream_task(aborted_b.clone()),
            )
            .await;

        // Client "a" disconnects while client "b" stays connected.
        manager.remove_listener(&client_a).await;
        // Give the runtime a moment to drop the aborted task.
        sleep(Duration::from_millis(50)).await;

        assert!(aborted_a.load(Ordering::SeqCst));
        assert!(!aborted_b.load(Ordering::SeqCst));
    }

    // A client may disconnect while `open_device` is still discovering
    // characteristics. Registering its stream afterwards would leak the task,
    // `remove_listener` has already swept the registry.
    #[tokio::test]
    async fn register_notification_stream_rejects_disconnected_client() {
        let manager = AdapterManager::new().await.expect("manager");
        let client_a = ConnectionBroadcast::new("a".to_string()).expect("broadcast");
        manager.add_listener(client_a.clone()).await;
        manager.remove_listener(&client_a).await;

        let aborted = Arc::new(AtomicBool::new(false));
        let registered = manager
            .register_notification_stream(
                "a".to_string(),
                "dev1".to_string(),
                NotificationCharacteristic::Read,
                pending_stream_task(aborted.clone()),
            )
            .await;
        // Give the runtime a moment to drop the aborted task.
        sleep(Duration::from_millis(50)).await;

        assert!(!registered);
        assert!(aborted.load(Ordering::SeqCst));
    }

    fn in_a_minute() -> tokio::time::Instant {
        tokio::time::Instant::now() + Duration::from_secs(60)
    }

    // The adapter is powered on, but there is none to scan with: only the demand of
    // the client is recorded.
    async fn want_scan(manager: &AdapterManager) {
        manager.update_adapter_state(AdapterState::Enabled).await;
        manager.scan.turn().await.start().await.expect("start");
    }

    // Finding 3 of https://github.com/trezor/trezor-suite/issues/31948:
    // scanning must stop with the last client, not with the client that
    // originally started it.
    #[tokio::test]
    async fn scanning_stops_with_the_last_listener() {
        let manager = AdapterManager::new().await.expect("manager");
        let client_a = ConnectionBroadcast::new("a".to_string()).expect("broadcast");
        let client_b = ConnectionBroadcast::new("b".to_string()).expect("broadcast");
        manager.add_listener(client_a.clone()).await;
        manager.add_listener(client_b.clone()).await;
        want_scan(&manager).await;

        // The client that started the scan disconnects first.
        manager.remove_listener(&client_a).await;
        assert!(manager.scan.is_wanted());

        // The last client disconnects.
        let cleanup = manager.remove_listener(&client_b).await;
        cleanup.expect("the last listener").await.expect("cleanup");
        assert!(!manager.scan.is_wanted());
    }

    #[tokio::test]
    async fn queued_starts_do_not_publish_a_scan_or_outlive_their_client() {
        let manager = AdapterManager::new().await.expect("manager");
        let client = ConnectionBroadcast::new("client".to_string()).expect("broadcast");
        manager.add_listener(client.clone()).await;
        let turn = manager.scan.turn().await;

        let start = || {
            Box::pin(crate::server::methods::start_scan(
                manager.clone(),
                client.clone(),
            ))
        };
        let mut first = start();
        let mut second = start();
        assert!(futures::poll!(&mut first).is_pending());
        assert!(futures::poll!(&mut second).is_pending());
        assert!(!manager.scan.is_wanted());
        let mut cleanup = manager
            .remove_listener(&client)
            .await
            .expect("the last listener");
        assert!(futures::poll!(&mut cleanup).is_pending());

        drop(turn);
        for request in [first, second] {
            assert!(matches!(
                request.await,
                Err(crate::server::types::MethodError::Adapter(
                    AdapterError::ClientDisconnected
                ))
            ));
        }
        cleanup.await.expect("cleanup");
        assert!(!manager.scan.is_wanted());
    }

    #[tokio::test(start_paused = true)]
    async fn busy_scan_requests_leave_the_scan_demand_untouched() {
        use crate::server::{methods, types::MethodError};

        async fn assert_busy(manager: &AdapterManager, client: &ConnectionBroadcast, wanted: bool) {
            let (stop, start) = tokio::join!(
                methods::stop_scan(manager.clone()),
                methods::start_scan(manager.clone(), client.clone()),
            );
            for result in [stop, start] {
                assert!(matches!(
                    result,
                    Err(MethodError::Adapter(AdapterError::RadioBusy))
                ));
            }
            assert_eq!(manager.scan.is_wanted(), wanted);
        }

        let manager = AdapterManager::new().await.expect("manager");
        let client = ConnectionBroadcast::new("client".to_string()).expect("broadcast");
        manager.add_listener(client.clone()).await;

        let turn = manager.scan.turn().await;
        assert_busy(&manager, &client, false).await;
        drop(turn);

        want_scan(&manager).await;
        let _turn = manager.scan.turn().await;
        assert_busy(&manager, &client, true).await;
    }

    #[tokio::test]
    async fn last_listener_cleans_up_after_a_cancelled_stop() {
        let manager = AdapterManager::new().await.expect("manager");
        let client = ConnectionBroadcast::new("client".to_string()).expect("broadcast");
        manager.add_listener(client.clone()).await;
        want_scan(&manager).await;
        let turn = manager.scan.turn().await;

        let mut stop = Box::pin(crate::server::methods::stop_scan(manager.clone()));
        assert!(futures::poll!(&mut stop).is_pending());
        assert!(manager.scan.is_wanted());
        let mut cleanup = manager
            .remove_listener(&client)
            .await
            .expect("the last listener");
        assert!(futures::poll!(&mut cleanup).is_pending());
        drop(stop);
        assert!(manager.scan.is_wanted());

        drop(turn);
        cleanup.await.expect("cleanup");
        assert!(!manager.scan.is_wanted());
    }

    // The scan ends with the last client and the last connection, not before.
    #[cfg(target_os = "linux")]
    #[tokio::test(start_paused = true)]
    async fn last_listener_leaves_during_a_connection_without_waiting() {
        let manager = AdapterManager::new().await.expect("manager");
        let client = ConnectionBroadcast::new("client".to_string()).expect("broadcast");
        manager.add_listener(client.clone()).await;
        want_scan(&manager).await;
        let _connection = manager
            .lock_connection("device", in_a_minute())
            .await
            .expect("connection");

        let cleanup = manager.remove_listener(&client).await;
        // a timeout, so a regression fails instead of a hang
        tokio::time::timeout(Duration::from_secs(1), cleanup.expect("the last listener"))
            .await
            .expect("the cleanup must not wait for the connection")
            .expect("cleanup");
        assert!(!manager.scan.is_wanted());
    }

    #[cfg(target_os = "linux")]
    #[tokio::test(start_paused = true)]
    async fn stop_scan_during_a_connection_does_not_wait() {
        use crate::server::{methods, types::WsResponsePayload};

        let manager = AdapterManager::new().await.expect("manager");
        want_scan(&manager).await;
        let _connection = manager
            .lock_connection("device", in_a_minute())
            .await
            .expect("connection");

        let started = tokio::time::Instant::now();
        assert!(matches!(
            methods::stop_scan(manager.clone()).await,
            Ok(WsResponsePayload::Success { success: true })
        ));
        assert_eq!(started.elapsed(), Duration::ZERO);
        assert!(!manager.scan.is_wanted());
    }

    // The test page sends stop_scan more than once.
    #[tokio::test]
    async fn repeated_stop_requests_succeed() {
        use crate::server::{methods, types::WsResponsePayload};

        let manager = AdapterManager::new().await.expect("manager");
        want_scan(&manager).await;

        for _ in 0..3 {
            assert!(matches!(
                methods::stop_scan(manager.clone()).await,
                Ok(WsResponsePayload::Success { success: true })
            ));
            assert!(!manager.scan.is_wanted());
        }
    }

    // The stop of a scan must not start the always-retrying adapter loader, and
    // there is nothing to stop without an adapter.
    #[tokio::test]
    async fn stopping_a_scan_without_an_adapter_does_not_start_the_loader() {
        use crate::server::{methods, types::WsResponsePayload};

        let manager = AdapterManager::new().await.expect("manager");

        assert!(matches!(
            methods::stop_scan(manager.clone()).await,
            Ok(WsResponsePayload::Success { success: true })
        ));
        assert!(manager.manager_state.lock().await.adapter_loader.is_none());
    }

    // A client starts the scan again when the adapter is enabled again. That
    // start must not find the demand of the scan the adapter stopped.
    #[tokio::test]
    async fn adapter_off_resets_the_scan_demand() {
        let manager = AdapterManager::new().await.expect("manager");
        want_scan(&manager).await;

        manager.update_adapter_state(AdapterState::Disabled).await;

        assert!(!manager.scan.is_wanted());
    }

    // The request computes the deadline from its timeout, the manager only reports it.
    #[tokio::test(start_paused = true)]
    async fn a_connection_that_waits_past_its_deadline_is_busy() {
        let manager = AdapterManager::new().await.expect("manager");
        let _first = manager
            .lock_connection("device", in_a_minute())
            .await
            .expect("connection");
        let started = tokio::time::Instant::now();

        assert!(matches!(
            manager
                .lock_connection("device", started + Duration::from_secs(5))
                .await,
            Err(AdapterError::RadioBusy)
        ));
        assert_eq!(started.elapsed(), Duration::from_secs(5));
    }
}
