import { type ReactNode, createContext, useContext, useState } from 'react';

import {
    type BluetoothInitStatus,
    type DesktopBluetoothDevice,
    NEARBY_DEVICES_LAST_UPDATED_LIMIT,
    isBluetoothDeviceReachable,
    selectBluetoothInitStatus,
} from '@suite/bluetooth';
import { selectDeviceDefaultConnectionMode, setConnectionMode } from '@suite/device';
import {
    prepareSelectAllDevices,
    selectKnownDevices,
    selectNearbyDevices,
} from '@suite-common/bluetooth';
import { useServices } from '@trezor/dependency-injection';
import { isDesktop } from '@trezor/env-utils';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import {
    type UseBluetoothConnectionReturn,
    useBluetoothConnection,
} from '../hook/useBluetoothConnection';
import {
    type UseBluetoothScanningReturn,
    useBluetoothScanning,
} from '../hook/useBluetoothScanning';

export type ConnectionGlobalModalContextProps = UseBluetoothScanningReturn &
    UseBluetoothConnectionReturn & {
        isBluetoothMode: boolean;
        bluetoothInitStatus: BluetoothInitStatus;
        devices: DesktopBluetoothDevice[];
        shouldShowBluetoothUnPairDeviceList: boolean;
        showHints: boolean;
        shouldPairAgain: boolean;
        showRemoveFromOsBluetooth: boolean;
        openShowRemoveFromOsBluetooth: () => void;
        closeShowRemoveFromOsBluetooth: () => void;
        onReScanClick: () => void;
        toggleBluetoothMode: () => void;
        toggleShowHints: () => void;
        toggleShouldPairAgain: () => void;
    };

const ConnectionGlobalModalReactContext = createContext<ConnectionGlobalModalContextProps>({
    isBluetoothMode: false,
    bluetoothInitStatus: 'initializing',

    devices: [],
    selectedDevice: undefined,
    notConnectedKnownDevices: [],
    notConnectedNearbyDevices: [],
    manuallyPairedConnectedDevices: [],
    shouldShowBluetoothUnPairDeviceList: false,

    showHints: false,
    shouldPairAgain: false,
    showRemoveFromOsBluetooth: false,

    onConnect: async () => {},
    handlePairingCancel: async () => {},
    onReScanClick: () => {},
    openShowRemoveFromOsBluetooth: () => {},
    closeShowRemoveFromOsBluetooth: () => {},
    toggleBluetoothMode: () => {},
    toggleShowHints: () => {},
    toggleShouldPairAgain: () => {},
});

const selectAllDevices = prepareSelectAllDevices<DesktopBluetoothDevice>();

const useConnectionGlobalModal = () => {
    const { dispatch } = useServices(injectDispatch);
    const [showHints, setShowHints] = useState(false);
    const [shouldPairAgain, setShouldPairAgain] = useState(false);
    const [showRemoveFromOsBluetooth, setShowRemoveFromOsBluetooth] = useState(false);

    const defaultConnectionMode = useSelector(selectDeviceDefaultConnectionMode);

    const nearbyDevices = useSelector(selectNearbyDevices);
    const knownDevices = useSelector(selectKnownDevices);
    const bluetoothInitStatus = useSelector(selectBluetoothInitStatus);

    const isBluetoothMode = defaultConnectionMode === 'bluetooth' && isDesktop();

    const toggleBluetoothMode = () => {
        dispatch(setConnectionMode(isBluetoothMode ? 'cable' : 'bluetooth'));
    };

    const toggleShowHints = () => {
        setShowHints(!showHints);
    };

    const toggleShouldPairAgain = () => {
        setShouldPairAgain(!shouldPairAgain);
    };

    const openShowRemoveFromOsBluetooth = () => {
        setShouldPairAgain(false);
        setShowRemoveFromOsBluetooth(!showRemoveFromOsBluetooth);
    };

    const closeShowRemoveFromOsBluetooth = () => {
        setShowRemoveFromOsBluetooth(false);
        toggleShouldPairAgain();
    };

    const allDevices = useSelector(selectAllDevices);

    const devices = allDevices.filter(it => {
        // Can't be defined at render scope because it would be memoized by React compiler as const across renders
        // eslint-disable-next-line react-hooks/purity
        const now = Date.now();
        const isDeviceUnresponsiveForTooLong =
            it.lastUpdatedTimestamp < now - NEARBY_DEVICES_LAST_UPDATED_LIMIT;

        if (isDeviceUnresponsiveForTooLong) {
            // If the device is connected or paired (it may have been paired in the OS system directly)
            // => do not filter it based isDeviceUnresponsiveForTooLong
            return isBluetoothDeviceReachable(it);
        }

        return true;
    });

    const { onReScanClick } = useBluetoothScanning({
        bluetoothMode: isBluetoothMode,
        isBluetoothReady: bluetoothInitStatus === 'ready',
        devices,
        setShowHints,
    });

    const {
        selectedDevice,
        notConnectedKnownDevices,
        notConnectedNearbyDevices,
        manuallyPairedConnectedDevices,
        onConnect,
        handlePairingCancel,
    } = useBluetoothConnection({
        devices,
        onReScanClick,
    });

    // special state when user is prompted to unpair the device and then pair again
    // if he has any known device but no nearby devices were found
    const shouldShowBluetoothUnPairDeviceList =
        nearbyDevices.length === 0 &&
        notConnectedKnownDevices.length >= knownDevices.length &&
        knownDevices.length > 0 &&
        shouldPairAgain;

    return {
        shouldPairAgain,
        showHints,
        isBluetoothMode,
        bluetoothInitStatus,
        devices,
        selectedDevice,
        allDevices,
        toggleBluetoothMode,
        toggleShowHints,
        toggleShouldPairAgain,
        handlePairingCancel,
        onConnect,
        onReScanClick,
        openShowRemoveFromOsBluetooth,
        closeShowRemoveFromOsBluetooth,
        showRemoveFromOsBluetooth,
        notConnectedKnownDevices,
        shouldShowBluetoothUnPairDeviceList,
        notConnectedNearbyDevices,
        manuallyPairedConnectedDevices,
    };
};

export const useConnectionGlobalModalContext = () => useContext(ConnectionGlobalModalReactContext);

type ConnectionGlobalModalProviderProps = {
    children: ReactNode;
};

export const ConnectionGlobalModalProvider = ({ children }: ConnectionGlobalModalProviderProps) => {
    const contextValue = useConnectionGlobalModal();

    return (
        <ConnectionGlobalModalReactContext.Provider value={contextValue}>
            {children}
        </ConnectionGlobalModalReactContext.Provider>
    );
};
