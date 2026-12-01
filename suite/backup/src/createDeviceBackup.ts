import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { type TrezorDevice } from '@suite-common/suite-types';
import { notificationsActions } from '@suite-common/toast-notifications';
import { type GetTrezorConnectDep } from '@trezor/connect-common';
import { type Observable, createObservableState } from '@trezor/dependency-injection';
import { type DispatchDep } from '@trezor/redux-utils';

import type { BackupDeviceParams } from './types';

export type BackupRun =
    | { status: 'idle' }
    | { status: 'in-progress' }
    | { status: 'succeeded' }
    | { status: 'failed'; error: string };

export type StartBackupParams = {
    devicePath: TrezorDevice['path'];
    params?: BackupDeviceParams;
    skipSuccessToast?: boolean;
};

/** @serviceContract */
export type DeviceBackup = {
    run: Observable<BackupRun>;
    canStart: () => boolean;
    start: (params: StartBackupParams) => Promise<void>;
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
    DesktopAnalyticsDep;

const idleRun: BackupRun = { status: 'idle' };

export const createDeviceBackup = (deps: DeviceBackupDeps): DeviceBackup => {
    const { state: run, update } = createObservableState(idleRun);

    const canStart = () => run.getSnapshot().status !== 'in-progress';

    const start = async ({ devicePath, params = {}, skipSuccessToast }: StartBackupParams) => {
        if (!canStart()) {
            return;
        }

        update({ status: 'in-progress' });

        const result = await deps.getTrezorConnect().backupDevice({
            ...params,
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
