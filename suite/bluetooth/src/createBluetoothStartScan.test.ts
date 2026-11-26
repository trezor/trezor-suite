import { bluetoothActions } from '@suite-common/bluetooth';
import { createMockDeps } from '@trezor/dependency-injection';

import { type BluetoothStartScanDeps, createBluetoothStartScan } from './createBluetoothStartScan';
import { type BluetoothInitStatus } from './desktopBluetoothReducer';

describe('createBluetoothStartScan', () => {
    const setup = (success: boolean, initStatus: BluetoothInitStatus = 'ready') => {
        const deps = createMockDeps<BluetoothStartScanDeps>({
            dispatch: action => action,
            bluetoothIpc: {
                startScan: () =>
                    Promise.resolve(
                        success
                            ? { success: true }
                            : { success: false, error: { message: 'x', code: 'x' } },
                    ),
            },
            getInitStatus: () => initStatus,
        });

        return { run: createBluetoothStartScan(deps), deps };
    };

    it('sets scan status to running after successful IPC start', async () => {
        const { run, deps } = setup(true);
        await run();
        expect(deps.bluetoothIpc.startScan).toHaveBeenCalledWith('ui');
        expect(deps.dispatch).toHaveBeenCalledWith(
            bluetoothActions.scanStatusAction({ status: 'running' }),
        );
    });

    it.each(['initializing', 'failed'] as const)(
        'does not start a scan while the helper is %s',
        async initStatus => {
            const { run, deps } = setup(true, initStatus);

            await expect(run()).resolves.toEqual({
                success: false,
                error: { message: 'Bluetooth helper is not initialized', code: 'unknown' },
            });
            expect(deps.bluetoothIpc.startScan).not.toHaveBeenCalled();
            expect(deps.dispatch).not.toHaveBeenCalled();
        },
    );
});
