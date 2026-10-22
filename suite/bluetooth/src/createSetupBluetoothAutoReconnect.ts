import { type FirmwareUpdateState } from '@suite-common/firmware';
import { type TrezorDevice } from '@suite-common/suite-types';
import TrezorConnect from '@trezor/connect';
import { bluetoothIpc } from '@trezor/transport-bluetooth';
import { resolveAfter } from '@trezor/utils';

import { type DesktopBluetoothDevice, fromBluetoothDevice } from './DesktopBluetoothDevice';
import { type BackgroundScan } from './bluetoothBackgroundScan';
import { type BluetoothConnectDevice } from './createBluetoothConnectDevice';
import { type DesktopBluetoothState } from './desktopBluetoothReducer';

type SetupBluetoothAutoReconnectDeps = {
    getKnownDevices: () => DesktopBluetoothDevice[];
    getConnectingDeviceIds: () => string[];
    getAdapterStatus: () => DesktopBluetoothState['adapterStatus'];
    getAutoConnectPolicy: () => DesktopBluetoothState['autoConnectPolicy'];
    getTrezorDevices: () => TrezorDevice[];
    getFirmware: () => FirmwareUpdateState;
    backgroundScan: BackgroundScan;
    connectDevice: BluetoothConnectDevice;
};

type SetupBluetoothAutoReconnect = () => Promise<void>;

type AttemptDeviceConnectDeps = Omit<SetupBluetoothAutoReconnectDeps, 'backgroundScan'>;

const attemptDeviceConnect = async (
    deps: AttemptDeviceConnectDeps,
    device: DesktopBluetoothDevice,
) => {
    const knownDevice = deps.getKnownDevices().find(d => d.id === device.id);
    const connectingDevices = deps.getConnectingDeviceIds();
    const adapterStatus = deps.getAdapterStatus();
    const suiteDevices = deps.getTrezorDevices();
    const firmwareStatus = deps.getFirmware();

    if (adapterStatus === 'power-suspending') {
        // system is going to sleep
        return;
    }

    if (!knownDevice || connectingDevices.includes(knownDevice.id)) {
        return;
    }

    const isFwUpdateProcess = firmwareStatus.status !== 'initial';
    if (isFwUpdateProcess) {
        // if FW update is in progress, only connect if it's the same device
        if (firmwareStatus.cachedDevice?.descriptor.id !== device.id) {
            return;
        }
    } else {
        // wait to acquire existing devices before connecting to the new one
        const hasUnacquiredDevice = suiteDevices.some(d => d.type === 'unacquired');
        // prioritize USB if already connected
        const hasSameUsbDevice = suiteDevices.some(
            d => d.id === knownDevice.deviceId && d.descriptor.apiType === 'usb' && d.connected,
        );

        if (hasUnacquiredDevice || hasSameUsbDevice) {
            return;
        }
    }

    // do not hijack BT connection
    const autoConnectPolicy = deps.getAutoConnectPolicy();
    const devicePolicy = autoConnectPolicy[knownDevice.id];
    const isConnectable =
        device.connectionStatus.type === 'disconnected' &&
        devicePolicy?.type !== 'autoconnect-disabled' &&
        !device.manufacturerData.filterPolicy?.pairing;

    // NOTE
    // linux is caching manufacturerData
    // they will be always received as device is in pairing mode even if it not (until adapter reconnection)
    // manufacturerData are updates are sent properly only if there are 2 apps paired with one trezor and both are enabled (desktop + mobile)
    // TODO: in case of complains regarding auto reconnection on linux enable timeout based on recent disconnection timestamp
    // if (
    //     devicePolicy?.type === 'recently-disconnected' &&
    //     knownDevice.manufacturerData.filterPolicy?.pairing &&
    //     Date.now() - devicePolicy.timestamp < 10000
    // ) {
    //     isConnectable = false;
    // }

    if (isConnectable) {
        await deps.connectDevice(device.id);
    }
};

export const createSetupBluetoothAutoReconnect =
    (deps: SetupBluetoothAutoReconnectDeps): SetupBluetoothAutoReconnect =>
    () => {
        // Wait for 3 seconds or earlier if a connected device is detected.
        // The delay shouldn't be too perceptible, since other things are also loading at app start.
        // If user connects a device via USB, we don't start the BT connection,
        // this avoids clashes where both USB and BT try to connect at the same time.
        //
        // The helper starts after `@suite/ready`, so a device plugged in during the boot already
        // emitted its `device-connect` before this listener exists. Check the current device list
        // first, otherwise the wait always runs in full after the UI is up.
        const hasConnectedUsbDevice = deps
            .getTrezorDevices()
            .some(device => device.descriptor.apiType === 'usb' && device.connected);

        const waitForDevice = hasConnectedUsbDevice
            ? Promise.resolve()
            : new Promise<void>(resolve => {
                  const cleanup = () => {
                      TrezorConnect.off('device-connect', cleanup);
                      resolve();
                  };
                  TrezorConnect.on('device-connect', cleanup);
                  resolveAfter(3000).then(cleanup);
              });

        return waitForDevice.then(() => {
            // Start attempting to connect to known BT devices
            bluetoothIpc.on('device-update', async deviceIpc => {
                const device = fromBluetoothDevice(deviceIpc);
                await attemptDeviceConnect(deps, device);
            });

            // If we already have some paired devices, we assume user will have a BT device,
            // and therefore we start looking for it.
            const knownDevices = deps.getKnownDevices();
            if (knownDevices.length > 0) {
                deps.backgroundScan.start();
            }
        });
    };
