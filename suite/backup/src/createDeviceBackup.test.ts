import { events } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { notificationsActions } from '@suite-common/toast-notifications';
import { asDeviceUniquePath } from '@trezor/connect';
import { mock } from '@trezor/dependency-injection';

import { type DeviceBackupDeps, createDeviceBackup } from './createDeviceBackup';

const devicePath = asDeviceUniquePath('1');

type BackupDeviceResponse = Awaited<
    ReturnType<ReturnType<DeviceBackupDeps['getTrezorConnect']>['backupDevice']>
>;

const setup = (response: BackupDeviceResponse) => {
    const backupDevice = mock(() => Promise.resolve(response));
    const getFeatures = mock();
    const dispatch = mock();
    const analytics = mockDesktopAnalytics();
    const deviceBackup = createDeviceBackup({
        getTrezorConnect: () => ({ backupDevice, getFeatures }),
        dispatch,
        analytics,
    });

    return { deviceBackup, dispatch, analytics };
};

const successResponse = { success: true, payload: { message: '' } } as BackupDeviceResponse;
const errorResponse = {
    success: false,
    payload: { error: 'avadakedavra' },
    error: { message: 'avadakedavra' },
} as unknown as BackupDeviceResponse;

describe(createDeviceBackup.name, () => {
    it('backup success', async () => {
        const { deviceBackup, dispatch, analytics } = setup(successResponse);

        const run = deviceBackup.start({ devicePath, params: {} });

        expect(deviceBackup.run.getSnapshot()).toEqual({ status: 'in-progress' });
        await run;
        expect(dispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                type: notificationsActions.addToast.type,
                payload: expect.objectContaining({ type: 'backup-success' }),
            }),
        );
        expect(deviceBackup.run.getSnapshot()).toEqual({ status: 'succeeded' });
        expect(analytics.report).toHaveBeenCalledTimes(1);
        expect(analytics.report).toHaveBeenCalledWith({
            type: events.createBackupEvent.name,
            payload: {
                status: 'finished',
                error: '',
            },
        });
    });

    it('backup success with skipSuccessToast', async () => {
        const { deviceBackup, dispatch } = setup(successResponse);

        await deviceBackup.start({ devicePath, params: {}, skipSuccessToast: true });

        expect(dispatch).not.toHaveBeenCalledWith(
            expect.objectContaining({
                type: notificationsActions.addToast.type,
                payload: expect.objectContaining({ type: 'backup-success' }),
            }),
        );
    });

    it('backup error', async () => {
        const { deviceBackup, dispatch } = setup(errorResponse);

        const run = deviceBackup.start({ devicePath, params: {} });

        expect(deviceBackup.run.getSnapshot()).toEqual({ status: 'in-progress' });
        await run;
        expect(dispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                type: notificationsActions.addToast.type,
                payload: expect.objectContaining({ type: 'backup-failed' }),
            }),
        );
        expect(deviceBackup.run.getSnapshot()).toEqual({
            status: 'failed',
            error: 'avadakedavra',
        });
    });
});
