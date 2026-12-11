import { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';

import { injectBluetooth } from '@suite/bluetooth';
import { selectSuiteLifecycleStatus } from '@suite/suite-lifecycle';
import { useServices } from '@trezor/dependency-injection';

/**
 * Starts the desktop bluetooth helper once the suite is ready, on the same trigger the coinjoin
 * code uses for its startup work (`@suite/ready`).
 *
 * Starting after ready means connect init, the device list and the first USB enumeration are
 * already done, so BLE discovery and auto-reconnect cannot race with them. Deliberately not part
 * of the shared init thunk: the helper exists only in the desktop app.
 */
export const useBluetoothInit = () => {
    const { bluetooth } = useServices(injectBluetooth);
    const status = useSelector(selectSuiteLifecycleStatus);
    const started = useRef(false);

    useEffect(() => {
        if (status !== 'ready' || started.current) return;
        started.current = true;

        void bluetooth.init();
    }, [bluetooth, status]);
};
