import { useCallback, useEffect, useRef } from 'react';

import { type DesktopBluetoothDevice, injectBluetooth } from '@suite/bluetooth';
import { bluetoothActions } from '@suite-common/bluetooth';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { type TimerId } from '@trezor/type-utils';

type UseBluetoothScanningProps = {
    bluetoothMode: boolean;
    isBluetoothReady: boolean;
    devices: DesktopBluetoothDevice[];
    setShowHints: (value: boolean) => void;
};

export type UseBluetoothScanningReturn = {
    onReScanClick: () => void;
};

const SCAN_TIMEOUT = 30_000;

export const useBluetoothScanning = ({
    bluetoothMode,
    isBluetoothReady,
    devices,
    setShowHints,
}: UseBluetoothScanningProps): UseBluetoothScanningReturn => {
    const { dispatch, bluetooth } = useServices(injectDispatch, injectBluetooth);
    const scannerTimerId = useRef<TimerId | null>(null);

    const clearScanTimer = useCallback(() => {
        if (scannerTimerId.current !== null) {
            clearTimeout(scannerTimerId.current);
            scannerTimerId.current = null;
        }
    }, []);

    const onReScanClick = useCallback(() => {
        clearScanTimer();

        // Retry the failed helper start; the scan begins when `initStatus` becomes ready.
        if (!isBluetoothReady) {
            void bluetooth.init();

            return;
        }

        void bluetooth.startScan();
        scannerTimerId.current = setTimeout(() => {
            setShowHints(true);
            dispatch(bluetoothActions.scanStatusAction({ status: 'idle' }));
        }, SCAN_TIMEOUT);
    }, [bluetooth, dispatch, isBluetoothReady, clearScanTimer, setShowHints]);

    // starts to scan for devices when connection mode is bluetooth and the helper is running
    useEffect(() => {
        if (bluetoothMode && isBluetoothReady) {
            void bluetooth.startScan();

            return () => {
                void bluetooth.stopScan();
            };
        }
    }, [bluetooth, bluetoothMode, isBluetoothReady]);

    // stop scanning (visually) after 30s
    useEffect(() => {
        if (bluetoothMode && isBluetoothReady) {
            scannerTimerId.current = setTimeout(() => {
                setShowHints(true);
                dispatch(bluetoothActions.scanStatusAction({ status: 'idle' }));
            }, SCAN_TIMEOUT);
        }

        return clearScanTimer;
    }, [dispatch, clearScanTimer, bluetoothMode, isBluetoothReady, setShowHints]);

    // stop scanning when devices are found
    useEffect(() => {
        if (devices.length > 0) {
            clearScanTimer();
            dispatch(bluetoothActions.scanStatusAction({ status: 'idle' }));
        }
    }, [devices, dispatch, clearScanTimer]);

    // Cleanup timer on unmount
    useEffect(
        () => () => {
            clearScanTimer();
        },
        [clearScanTimer],
    );

    // currently we need to check periodically for non-responsive devices and filter them out
    // we do not get update from bluetooth adapter when device is non responsive
    useEffect(() => {
        if (bluetoothMode) {
            const interval = setInterval(bluetooth.removeStaleDevices, 1_000);

            return () => clearInterval(interval);
        }
    }, [bluetooth, bluetoothMode]);

    return {
        onReScanClick,
    };
};
