import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { type TrezorDevice } from '@suite-common/suite-types';
import { notificationsActions } from '@suite-common/toast-notifications';
import { type GetTrezorConnectDep } from '@trezor/connect-common';
import { type Observable, createObservableState } from '@trezor/dependency-injection';
import { type DispatchDep } from '@trezor/redux-utils';

import type { BackupDeviceParams, ConfirmKey } from './types';

export type BackupRun =
    | { status: 'idle' }
    | { status: 'in-progress' }
    | { status: 'succeeded' }
    | { status: 'failed'; error: string };

export type StartBackupParams = {
    skipSuccessToast?: boolean;
};

/** @serviceContract */
export type DeviceBackup = {
    run: Observable<BackupRun>;
    canStart: () => boolean;
    start: (params?: StartBackupParams) => Promise<void>;
    reset: () => void;
};

export type DeviceBackupDep = {
    deviceBackup: DeviceBackup;
};

export const injectDeviceBackup = (services: DeviceBackupDep): DeviceBackupDep => ({
    deviceBackup: services.deviceBackup,
});

export type DeviceBackupDeps = GetTrezorConnectDep<'backupDevice' | 'getFeatures'> &
    DispatchDep &
    DesktopAnalyticsDep & {
        getSelectedDevice: () => TrezorDevice | undefined;
        getBackupConfirmations: () => ConfirmKey[];
        getIsDeviceLocked: () => boolean;
    };

const idleRun: BackupRun = { status: 'idle' };

const requiredConfirmations = [
    'has-enough-time',
    'is-in-private',
    'understands-what-seed-is',
] as const satisfies ConfirmKey[];

const getBackupDeviceParams = (device: TrezorDevice): BackupDeviceParams =>
    device.features?.backup_type === 'Slip39_Basic' ||
    device.features?.backup_type === 'Slip39_Basic_Extendable'
        ? {
              group_threshold: 1,
              groups: [{ member_count: 1, member_threshold: 1 }],
          }
        : {};

export const createDeviceBackup = (deps: DeviceBackupDeps): DeviceBackup => {
    const { state: run, update } = createObservableState(idleRun);

    const canStart = () => {
        const confirmations = deps.getBackupConfirmations();

        return (
            deps.getSelectedDevice() !== undefined &&
            requiredConfirmations.every(key => confirmations.includes(key)) &&
            !deps.getIsDeviceLocked() &&
            run.getSnapshot().status !== 'in-progress'
        );
    };

    const start = async ({ skipSuccessToast }: StartBackupParams = {}) => {
        const device = deps.getSelectedDevice();
        if (!device) {
            deps.dispatch(
                notificationsActions.addToast({ type: 'error', error: 'Device not connected' }),
            );

            return;
        }

        if (!canStart()) {
            return;
        }

        const devicePath = device.path;
        update({ status: 'in-progress' });

        const result = await deps.getTrezorConnect().backupDevice({
            ...getBackupDeviceParams(device),
            device: { path: devicePath },
        });

        if (!result.success) {
            // When backupDevice fails (e.g. user cancels it) features are not updated in connect so we need to update at suite level
            // in order for suite to know it, and do not allow user to recovery again and fail.
            await deps.getTrezorConnect().getFeatures({ device: { path: devicePath } });

            deps.dispatch(notificationsActions.addToast({ type: 'backup-failed' }));
            update({ status: 'failed', error: result.error.message });
            deps.analytics.report({
                type: events.createBackupEvent.name,
                payload: {
                    status: 'error',
                    error: result.error.message,
                },
            });

            return;
        }

        if (!skipSuccessToast) {
            deps.dispatch(notificationsActions.addToast({ type: 'backup-success' }));
        }
        update({ status: 'succeeded' });
        deps.analytics.report({
            type: events.createBackupEvent.name,
            payload: {
                status: 'finished',
                error: '',
            },
        });
    };

    return {
        run,
        canStart,
        start,
        reset: () => update(idleRun),
    };
};
