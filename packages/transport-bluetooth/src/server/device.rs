use crate::server::{
    platform::{BluetoothDevice, PlatformDevice},
    utils,
};
use btleplug::{
    api::{Peripheral as _, PeripheralProperties},
    platform::Peripheral,
};
use log::{info, warn};
use std::{
    collections::HashMap,
    error::Error,
    sync::{Arc, Mutex},
};
use uuid::{uuid, Uuid};

#[derive(serde::Serialize, Clone, Debug)]
#[serde(tag = "type", rename_all = "kebab-case")]
pub enum DeviceConnectionStatus {
    Disconnected,
    Pairing {
        pin: Option<String>,
    },
    #[cfg_attr(target_os = "macos", allow(dead_code))]
    Paired, // not used in macos
    PairingError {
        error: String,
    },
    Connecting,
    Connected,
}

#[derive(serde::Serialize, Clone, Debug)]
struct TrezorDeviceProps {
    /// name changes dynamically. example: switching from/to bootloader or windows advertisement packet delay/order
    name: String,
    /// address changes during pairing process (linux)
    /// address is unknown on mac, id is used instead
    #[serde(rename = "macAddress")]
    address: String,
    /// advertisement data. may be updated dynamically
    data: Vec<u8>,
    /// when `data` was last advertised.
    /// only an advertisement refreshes it: a properties read returns the system cache.
    /// 0 (unknown) until the first advertisement is received
    #[serde(rename = "dataTimestamp")]
    data_timestamp: u128,
    paired: bool,
    connected: bool,
    #[serde(rename = "connectionStatus")]
    connection_status: DeviceConnectionStatus,
    /// when it was discovered for the first time.
    /// linux reports paired devices even if device is not sending advertisements.
    /// used for sorting device list in AdapterManager
    #[serde(skip_serializing)]
    discovery_timestamp: u128,
    /// when the device started to advertise: the discovery, or the first advertisement after a silence.
    /// a properties read reports the system cache, so it is not activity: linux lists devices that are
    /// not advertising at all. `data` is just a cached copy until the first advertisement arrives.
    #[serde(rename = "advertisingSinceTimestamp")]
    advertising_since_timestamp: u128,
    /// when it was updated.
    #[serde(rename = "lastUpdatedTimestamp")]
    timestamp: u128,
    /// when the last update event was emitted. used for event overflow throttling
    #[serde(skip_serializing)]
    event_timestamp: u128,
    /// signal strength, 0: weak, -100: strong
    rssi: i16,
}

/// no advertisement for longer than this means that the device was not advertising.
/// keep in sync with MANUFACTURER_DATA_MAX_AGE_MS in the client (same silence, counted on advertisements)
const ADVERTISING_GAP_MS: u128 = 3000;

impl TrezorDeviceProps {
    /// the device was heard. any update refreshes `lastUpdatedTimestamp`
    fn mark_updated(&mut self, now: u128) {
        self.timestamp = now;
    }

    /// the manufacturer data was advertised, so `data` is fresh. An advertisement after a silence
    /// means that the device started to advertise again. Only advertisements count: a properties read
    /// reports the system cache, and the pauses between scan windows would look like a fresh start.
    fn mark_advertised(&mut self, now: u128) {
        if self.data_timestamp == 0 || now.saturating_sub(self.data_timestamp) > ADVERTISING_GAP_MS
        {
            self.advertising_since_timestamp = now;
        }
        self.data_timestamp = now;
        self.timestamp = now;
    }

    /// throttle update events: emit if something changed or the last event is older than 500ms
    fn throttle_event(&mut self, is_updated: bool, now: u128) -> bool {
        let emit = is_updated || now.saturating_sub(self.event_timestamp) > 500;
        if emit {
            self.event_timestamp = now;
        }
        emit
    }
}

#[derive(Clone, Debug)]
pub struct TrezorDevice {
    /// id is static during one adapter session
    /// id changes on second connection after pairing (linux)
    id: String,
    props: Arc<Mutex<TrezorDeviceProps>>,
}

#[derive(Debug, thiserror::Error)]
pub enum DeviceError {
    #[error("Properties missing")]
    PropertiesMissing,

    #[error("BtleplugError: {0}")]
    Btleplug(#[from] btleplug::Error),
}

impl serde::Serialize for TrezorDevice {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: serde::Serializer,
    {
        #[derive(serde::Serialize)]
        struct TrezorDeviceView<'a> {
            id: &'a str,
            #[serde(flatten)]
            props: &'a TrezorDeviceProps,
        }

        match self.props.lock() {
            Ok(props) => TrezorDeviceView {
                id: &self.id,
                props: &props,
            }
            .serialize(serializer),
            Err(error) => {
                warn!("TrezorDevice serialization error: {}, {error}", self.id);
                #[derive(serde::Serialize)]
                struct ErrorView<'a> {
                    id: &'a str,
                    name: &'static str,
                    data: &'a Vec<u8>,
                }
                ErrorView {
                    id: &self.id,
                    name: "Lock error",
                    data: &vec![],
                }
                .serialize(serializer)
            }
        }
    }
}

const MANUFACTURER_DATA: u16 = 3881; // trezor-firmware CONFIG_BT_COMPANY_ID=0x0F29
pub const SERVICE_UUID: Uuid = uuid!("8c000001-a59b-4d58-a9ad-073df69fa1b1"); // trezor-firmware BT_UUID_TRZ_VAL
pub const CHARACTERISTIC_RX: Uuid = uuid!("8c000002-a59b-4d58-a9ad-073df69fa1b1"); // trezor-firmware BT_UUID_TRZ_TX_VAL
pub const CHARACTERISTIC_TX: Uuid = uuid!("8c000003-a59b-4d58-a9ad-073df69fa1b1"); // trezor-firmware BT_UUID_TRZ_RX_VAL
pub const CHARACTERISTIC_PUSH_NOTIFICATION: Uuid = uuid!("8c000004-a59b-4d58-a9ad-073df69fa1b1"); // trezor-firmware BT_UUID_TRZ_NOTIFY_VAL
pub const CHARACTERISTIC_BATTERY_LEVEL: Uuid = uuid!("00002a19-0000-1000-8000-00805f9b34fb"); // characteristic of battery service 0000180f-0000-1000-8000-00805f9b34fb

impl TrezorDevice {
    pub async fn new(peripheral: Peripheral, is_known: bool) -> Result<Self, Box<dyn Error>> {
        let PeripheralProperties {
            local_name,
            advertisement_name,
            manufacturer_data,
            rssi,
            ..
        } = &peripheral
            .properties()
            .await?
            .ok_or("PeripheralProperties missing")?;

        let id = &peripheral.id();
        let name = advertisement_name
            .clone()
            .or_else(|| local_name.clone())
            .unwrap_or_default();
        let data = manufacturer_data
            .get(&MANUFACTURER_DATA)
            .unwrap_or(&vec![])
            .clone();

        let connected = &peripheral.is_connected().await.unwrap_or(false);
        let connection_status = match connected {
            true => DeviceConnectionStatus::Connected,
            false => DeviceConnectionStatus::Disconnected,
        };
        let discovery_timestamp = utils::get_timestamp();
        let paired = match is_known {
            false => BluetoothDevice::is_paired(&peripheral)
                .await
                .unwrap_or(false),
            true => true,
        };
        let address = BluetoothDevice::get_address(peripheral);

        info!(
            "create TrezorDevice known: {is_known}, id: {id}, address: {address}, manufacturer_data: {manufacturer_data:?}"
        );

        let props = TrezorDeviceProps {
            name,
            address,
            data: data.to_vec(),
            data_timestamp: 0,
            paired,
            connected: *connected,
            connection_status,
            discovery_timestamp,
            advertising_since_timestamp: discovery_timestamp,
            timestamp: discovery_timestamp,
            event_timestamp: 0,
            rssi: rssi.unwrap_or(0),
        };

        Ok(Self {
            id: id.to_string(),
            props: Arc::new(Mutex::new(props)),
        })
    }

    pub fn get_id(&self) -> String {
        self.id.clone()
    }

    pub fn get_address(&self) -> String {
        match self.props.lock() {
            Ok(p) => p.address.to_string(),
            Err(_) => "".to_string(),
        }
    }

    pub fn set_connection_status(&self, new_status: DeviceConnectionStatus) {
        if let Ok(mut props) = self.props.lock() {
            props.connection_status =
                self.update_connection_status(&props.connection_status, new_status);
            if let DeviceConnectionStatus::Connected = &props.connection_status {
                props.connected = true;
            } else if let DeviceConnectionStatus::Disconnected = &props.connection_status {
                props.connected = false;
            }
        }
    }

    fn update_connection_status(
        &self,
        current_status: &DeviceConnectionStatus,
        new_status: DeviceConnectionStatus,
    ) -> DeviceConnectionStatus {
        // do not override status if device pairing failed, unless it connected successfully
        match (current_status, &new_status) {
            (
                DeviceConnectionStatus::PairingError { error: _ },
                DeviceConnectionStatus::Connected,
            ) => new_status,
            (DeviceConnectionStatus::PairingError { error: _ }, _) => current_status.clone(),
            _ => new_status,
        }
    }

    pub fn get_connection_status(&self) -> DeviceConnectionStatus {
        match self.props.lock() {
            Ok(p) => p.connection_status.clone(),
            Err(_) => DeviceConnectionStatus::Disconnected,
        }
    }

    pub fn is_paired(&self) -> bool {
        match self.props.lock() {
            Ok(p) => p.paired,
            Err(_) => false,
        }
    }

    pub fn set_is_paired(&self, value: bool) {
        if let Ok(mut props) = self.props.lock() {
            props.paired = value;
        }
    }

    pub fn get_discovery_timestamp(&self) -> u128 {
        match self.props.lock() {
            Ok(p) => p.discovery_timestamp,
            Err(_) => 0,
        }
    }

    pub async fn update_properties(&mut self, peripheral: Peripheral) -> Result<bool, DeviceError> {
        let mut is_updated = false;

        let PeripheralProperties {
            local_name,
            advertisement_name,
            manufacturer_data,
            rssi,
            ..
        } = &peripheral
            .properties()
            .await?
            .ok_or(DeviceError::PropertiesMissing)?;

        let is_connected = peripheral.is_connected().await.unwrap_or(false);
        let mut props = match self.props.lock() {
            Ok(p) => p,
            Err(_) => {
                return Err(DeviceError::PropertiesMissing);
            }
        };

        // manufacturer_data are dynamically changed
        // linux + windows: manufacturer_data are received after discovery
        // linux: manufacturer_data are not visible if device is not in pairing mode even if it's already paired
        // linux uses random mac address to send SCAN_REQ which is not recognized by Trezor while sending SCAN_RES (empty data)
        if let Some(new_data) = manufacturer_data.get(&MANUFACTURER_DATA) {
            if !new_data.is_empty() && &props.data != new_data {
                props.data = new_data.clone();
                is_updated = true;
            }
        }

        // advertisement_name may be changed
        // examples: bootloader, default label, device label change
        let name = advertisement_name
            .clone()
            .or_else(|| local_name.clone())
            .unwrap_or_default();
        if props.name != name {
            props.name = name;
            is_updated = true;
        }

        props.rssi = rssi.unwrap_or(0);
        if is_connected != props.connected {
            is_updated = true;
            props.connected = is_connected;

            if is_connected {
                #[cfg(target_os = "linux")]
                {
                    props.address = BluetoothDevice::get_address(peripheral);
                }
            } else {
                props.connection_status = self.update_connection_status(
                    &props.connection_status,
                    DeviceConnectionStatus::Disconnected,
                );
            }
        }

        let timestamp = utils::get_timestamp();
        let is_updated = props.throttle_event(is_updated, timestamp);
        props.mark_updated(timestamp);

        Ok(is_updated)
    }

    /// Handle ManufacturerDataAdvertisement of this device.
    /// Returns true if the update event should be emitted.
    /// `now` is owned by the caller, so throttling is testable.
    /// linux and windows report the advertisement's own data, macos the accumulated data of the
    /// peripheral: there, the presence of our entry does not prove the advertisement carried it.
    pub fn update_manufacturer_data(
        &self,
        manufacturer_data: &HashMap<u16, Vec<u8>>,
        now: u128,
    ) -> bool {
        // same rules as in update_properties: other manufacturers and empty data do not refresh `data`
        let Some(new_data) = manufacturer_data
            .get(&MANUFACTURER_DATA)
            .filter(|data| !data.is_empty())
        else {
            return false;
        };
        let Ok(mut props) = self.props.lock() else {
            return false;
        };

        let mut is_updated = props.data_timestamp == 0;
        if &props.data != new_data {
            props.data = new_data.clone();
            is_updated = true;
        }
        props.mark_advertised(now);

        props.throttle_event(is_updated, now)
    }

    pub async fn disconnect(&self) -> Result<(), DeviceError> {
        let mut props = match self.props.lock() {
            Ok(p) => p,
            Err(_) => {
                return Err(DeviceError::PropertiesMissing);
            }
        };

        props.connected = false;
        props.connection_status = self.update_connection_status(
            &props.connection_status,
            DeviceConnectionStatus::Disconnected,
        );

        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn device() -> TrezorDevice {
        TrezorDevice {
            id: "dev1".to_string(),
            props: Arc::new(Mutex::new(TrezorDeviceProps {
                name: "Trezor".to_string(),
                address: "00:00:00:00:00:00".to_string(),
                data: vec![],
                data_timestamp: 0,
                paired: false,
                connected: false,
                connection_status: DeviceConnectionStatus::Disconnected,
                discovery_timestamp: 1,
                advertising_since_timestamp: 1,
                timestamp: 1,
                event_timestamp: 0,
                rssi: 0,
            })),
        }
    }

    fn advertisement(company_id: u16, data: &[u8]) -> HashMap<u16, Vec<u8>> {
        HashMap::from([(company_id, data.to_vec())])
    }

    fn data_timestamp(device: &TrezorDevice) -> u128 {
        device.props.lock().unwrap().data_timestamp
    }

    #[test]
    fn data_timestamp_is_zero_before_first_advertisement() {
        let json = serde_json::to_value(device()).unwrap();

        assert_eq!(json["dataTimestamp"], serde_json::json!(0));
    }

    #[test]
    fn advertising_since_timestamp_is_serialized() {
        let json = serde_json::to_value(device()).unwrap();

        assert_eq!(json["advertisingSinceTimestamp"], serde_json::json!(1));
    }

    fn props_updated_at(timestamp: u128) -> TrezorDeviceProps {
        let device = device();
        let mut props = device.props.lock().unwrap().clone();
        props.advertising_since_timestamp = timestamp;
        props.data_timestamp = timestamp;
        props.timestamp = timestamp;
        props
    }

    #[test]
    fn property_update_after_silence_keeps_the_advertising_since_timestamp() {
        // the pauses between scan windows are longer than the gap, a properties read of the cache
        // must not make the device look like it just started to advertise
        let mut props = props_updated_at(1_000);

        props.mark_updated(1_001 + ADVERTISING_GAP_MS);

        assert_eq!(props.advertising_since_timestamp, 1_000);
        assert_eq!(props.timestamp, 1_001 + ADVERTISING_GAP_MS);
    }

    #[test]
    fn frequent_advertisements_keep_the_advertising_since_timestamp() {
        let mut props = props_updated_at(1_000);

        props.mark_advertised(1_000 + ADVERTISING_GAP_MS);

        assert_eq!(props.advertising_since_timestamp, 1_000);
        assert_eq!(props.data_timestamp, 1_000 + ADVERTISING_GAP_MS);
    }

    #[test]
    fn advertisement_after_silence_restarts_the_advertising_since_timestamp() {
        // linux lists the cached device while it is silent, it is heard when it is powered on later
        let mut props = props_updated_at(1_000);

        props.mark_advertised(1_001 + ADVERTISING_GAP_MS);

        assert_eq!(
            props.advertising_since_timestamp,
            1_001 + ADVERTISING_GAP_MS
        );
        assert_eq!(props.timestamp, 1_001 + ADVERTISING_GAP_MS);
    }

    #[test]
    fn manufacturer_data_advertisement_sets_data_and_timestamp() {
        let device = device();
        let now = 5_000;

        assert!(device.update_manufacturer_data(&advertisement(MANUFACTURER_DATA, &[1, 2, 3]), now));

        let json = serde_json::to_value(&device).unwrap();
        assert_eq!(json["data"], serde_json::json!([1, 2, 3]));
        assert_eq!(json["dataTimestamp"], serde_json::json!(now));
    }

    #[test]
    fn manufacturer_data_advertisement_after_silence_restarts_the_advertising_timestamps() {
        // a cached device that is powered on later is heard again, its old advertisement says nothing
        let device = device();
        {
            let mut props = device.props.lock().unwrap();
            props.advertising_since_timestamp = 1_000;
            props.data_timestamp = 1_000;
            props.timestamp = 1_000;
        }
        let now = 1_001 + ADVERTISING_GAP_MS;

        assert!(device.update_manufacturer_data(&advertisement(MANUFACTURER_DATA, &[1, 2, 3]), now));

        let props = device.props.lock().unwrap();
        assert_eq!(props.advertising_since_timestamp, now);
        assert_eq!(props.timestamp, now);
    }

    #[test]
    fn first_advertisement_restarts_the_advertising_since_timestamp() {
        // the device was discovered but `data` is still the cached copy, only an advertisement is fresh
        let device = device();
        let now = 1_000;

        assert!(device.update_manufacturer_data(&advertisement(MANUFACTURER_DATA, &[1, 2, 3]), now));

        assert_eq!(
            device.props.lock().unwrap().advertising_since_timestamp,
            now
        );
    }

    #[test]
    fn advertisement_refreshes_the_last_updated_timestamp() {
        let device = device();
        let now = 1_000;

        assert!(device.update_manufacturer_data(&advertisement(MANUFACTURER_DATA, &[1, 2, 3]), now));
        assert!(
            !device.update_manufacturer_data(&advertisement(MANUFACTURER_DATA, &[1, 2, 3]), now)
        );

        let props = device.props.lock().unwrap();
        assert_eq!(props.timestamp, now);
        assert_eq!(props.advertising_since_timestamp, now);
    }

    #[test]
    fn repeated_advertisement_refreshes_timestamp_but_throttles_event() {
        let device = device();
        let now = 5_000;
        assert!(device.update_manufacturer_data(&advertisement(MANUFACTURER_DATA, &[1, 2, 3]), now));

        assert!(!device
            .update_manufacturer_data(&advertisement(MANUFACTURER_DATA, &[1, 2, 3]), now + 400));
        assert_eq!(data_timestamp(&device), now + 400);
    }

    #[test]
    fn changed_data_emits_event_despite_throttle() {
        let device = device();
        let now = 5_000;
        assert!(device.update_manufacturer_data(&advertisement(MANUFACTURER_DATA, &[1, 2, 3]), now));

        assert!(device
            .update_manufacturer_data(&advertisement(MANUFACTURER_DATA, &[1, 2, 7]), now + 400));
        assert_eq!(device.props.lock().unwrap().data, vec![1, 2, 7]);
    }

    #[test]
    fn ignores_other_manufacturers_and_empty_data() {
        let device = device();

        assert!(
            !device.update_manufacturer_data(&advertisement(MANUFACTURER_DATA + 1, &[1]), 5_000)
        );
        assert!(!device.update_manufacturer_data(&advertisement(MANUFACTURER_DATA, &[]), 5_000));
        assert_eq!(data_timestamp(&device), 0);
        // an advertisement that carries nothing for us is not activity
        assert_eq!(device.props.lock().unwrap().timestamp, 1);
    }
}
