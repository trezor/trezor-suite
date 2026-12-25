import { bluetoothIpc } from '@trezor/transport-bluetooth';
import { resolveAfter } from '@trezor/utils';

import { type DesktopBluetoothDevice } from './DesktopBluetoothDevice';
import { type BluetoothInitStatus, type DesktopBluetoothState } from './desktopBluetoothReducer';
import { isBluetoothDeviceReachable } from './isBluetoothDeviceReachable';

const BACKGROUND_SCAN_INTERVAL = 6_000;
const BACKGROUND_SCAN_DURATION = 2_000;
// After app start, scan without gaps. A 2s scan window can miss a known device many times.
const STARTUP_SCAN_DURATION = 60_000;
const STARTUP_SCAN_CHECK_INTERVAL = 500;

export type BackgroundScan = {
    start: () => void;
    stop: () => void;
    restartIfNeeded: () => void;
};

export type BackgroundScanDeps = {
    getAdapterStatus: () => DesktopBluetoothState['adapterStatus'];
    getInitStatus: () => BluetoothInitStatus;
    getKnownDevices: () => DesktopBluetoothDevice[];
};

export type BackgroundScanOptions = {
    startupScanDuration?: number;
};

// TODO: add logger to deps
const logger = {
    warn: (message: string) => console.warn(`[Bluetooth BackgroundScan] ${message}`),
};

/**
 * BluetoothService internal dependency.
 */
export const createBackgroundScan = (
    deps: BackgroundScanDeps,
    { startupScanDuration = STARTUP_SCAN_DURATION }: BackgroundScanOptions = {},
): BackgroundScan => {
    let abortController: AbortController | undefined;
    let currentRun: Promise<void> | undefined;
    // Set on the first run. Only the scan right after app start is continuous.
    let startupScanUntil: number | undefined;

    const isWindowVisible = () => document.visibilityState === 'visible';

    const hasDisconnectedKnownDevice = () =>
        deps.getKnownDevices().some(device => !isBluetoothDeviceReachable(device));

    const shouldScan = () =>
        // the helper must be started first; `bluetoothIpc` has no client before that
        deps.getInitStatus() === 'ready' &&
        hasDisconnectedKnownDevice() &&
        // unknown - adapter was not used yet, try to use it.
        // enabled - adapter is ready for use.
        ['unknown', 'enabled'].includes(deps.getAdapterStatus());

    const run = async (signal: AbortSignal) => {
        startupScanUntil ??= performance.now() + startupScanDuration;
        const isStartupScan = () =>
            startupScanUntil !== undefined && performance.now() < startupScanUntil;

        while (!signal.aborted && shouldScan()) {
            const startedAt = performance.now();

            if (isWindowVisible()) {
                try {
                    const result = await bluetoothIpc.startScan('background');
                    if (!result.success) {
                        logger.warn('start_scan failed');
                    }

                    if (isStartupScan()) {
                        // Keep the scan open until all known devices are found or the time ends.
                        while (!signal.aborted && shouldScan() && isStartupScan()) {
                            await resolveAfter(STARTUP_SCAN_CHECK_INTERVAL, signal);
                        }
                    } else {
                        await resolveAfter(BACKGROUND_SCAN_DURATION, signal);
                    }
                } catch (error) {
                    if (signal.aborted && error === signal.reason) {
                        throw error;
                    }

                    logger.warn('scanning failed');
                } finally {
                    await bluetoothIpc
                        .stopScan('background')
                        .then(result => {
                            if (!result.success) {
                                logger.warn('stop_scan failed');
                            }
                        })
                        .catch(() => {
                            logger.warn('stop_scan failed');
                        });
                }
            }

            const elapsedTime = performance.now() - startedAt;
            const remainingDelay = Math.max(0, BACKGROUND_SCAN_INTERVAL - elapsedTime);
            await resolveAfter(remainingDelay, signal);
        }
    };

    const stop = () => abortController?.abort();

    const start = () => {
        if (abortController && !abortController.signal.aborted) {
            return;
        }

        const nextController = new AbortController();
        abortController = nextController;

        const nextRun = currentRun
            ? currentRun.then(() => run(nextController.signal))
            : run(nextController.signal);

        currentRun = nextRun
            .catch(() => {
                if (!nextController.signal.aborted) {
                    logger.warn('scanning failed');
                }
            })
            .finally(() => {
                if (abortController === nextController) {
                    abortController = undefined;
                    currentRun = undefined;
                }
            });
    };

    const restartIfNeeded = () => {
        if (shouldScan()) {
            start();
        } else {
            stop();
        }
    };

    return { start, stop, restartIfNeeded };
};
