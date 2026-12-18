import { type Dispatch } from 'redux';

import { AppUpdateEventStatus, type DesktopAnalyticsDep, events } from '@suite/analytics';
import { type DesktopApiDep, type UpdateInfo } from '@suite/desktop-app-api';
import { notificationsActions } from '@suite-common/toast-notifications';
import { type WithServices } from '@trezor/redux-utils';

import { getAppUpdatePayload } from './appUpdateAnalytics';
import {
    type DesktopUpdateRootState,
    UpdateState,
    desktopUpdateActions,
    selectDesktopUpdate,
    selectDesktopUpdateAllowPrerelease,
    selectDesktopUpdateAutomaticUpdateEnabled,
} from './desktopUpdateReducer';

type AvailableThunkState = DesktopUpdateRootState;

type AvailableThunkDeps = WithServices<DesktopAnalyticsDep>;

export const availableThunk =
    (info: UpdateInfo) =>
    (dispatch: Dispatch, getState: () => AvailableThunkState, extra: AvailableThunkDeps) => {
        const allowPrerelease = selectDesktopUpdateAllowPrerelease(getState());

        const payload = getAppUpdatePayload({
            status: AppUpdateEventStatus.Available,
            earlyAccessProgram: allowPrerelease,
            updateInfo: info,
        });
        extra.services.analytics.report({
            type: events.appUpdateEvent.name,
            payload,
        });

        dispatch(desktopUpdateActions.available(info));
    };

export const notAvailableThunk = (info: UpdateInfo) => (dispatch: Dispatch) => {
    if (info.isManualCheck) {
        dispatch(notificationsActions.addToast({ type: 'auto-updater-no-new' }));
    }

    dispatch(desktopUpdateActions.notAvailable(info));
};

export const notSupportedThunk = (info: UpdateInfo) => (dispatch: Dispatch) => {
    if (info.isManualCheck) {
        dispatch(
            notificationsActions.addToast({
                type: 'auto-updater-os-not-supported',
                version: info.version,
            }),
        );
    }

    dispatch(desktopUpdateActions.notSupported(info));
};

type DownloadThunkState = DesktopUpdateRootState;

type DownloadThunkDeps = WithServices<DesktopAnalyticsDep>;

export const downloadThunk =
    () => (dispatch: Dispatch, getState: () => DownloadThunkState, extra: DownloadThunkDeps) => {
        const { latest } = selectDesktopUpdate(getState());

        const payload = getAppUpdatePayload({
            status: AppUpdateEventStatus.Download,
            earlyAccessProgram: selectDesktopUpdateAllowPrerelease(getState()),
            updateInfo: latest,
        });
        extra.services.analytics.report({
            type: events.appUpdateEvent.name,
            payload,
        });

        dispatch(desktopUpdateActions.download());
    };

type ReadyThunkState = DesktopUpdateRootState;

type ReadyThunkDeps = WithServices<DesktopAnalyticsDep>;

export const readyThunk =
    (info: UpdateInfo) =>
    (dispatch: Dispatch, getState: () => ReadyThunkState, extra: ReadyThunkDeps) => {
        const { latest } = selectDesktopUpdate(getState());

        // update can fail even if it was downloaded successfully
        // TODO: Update successful status from electron layer
        const payload = getAppUpdatePayload({
            status: AppUpdateEventStatus.Downloaded,
            earlyAccessProgram: selectDesktopUpdateAllowPrerelease(getState()),
            updateInfo: latest,
        });
        extra.services.analytics.report({
            type: events.appUpdateEvent.name,
            payload,
        });

        dispatch(desktopUpdateActions.ready(info));
    };

type InstallUpdateThunkState = DesktopUpdateRootState;

type InstallUpdateThunkDeps = WithServices<
    DesktopAnalyticsDep & DesktopApiDep<'installUpdate' | 'setAutoInstallOnAppQuit'>
>;

type InstallUpdateThunkParams = { installNow: boolean };

export const installUpdateThunk =
    ({ installNow }: InstallUpdateThunkParams) =>
    (_: Dispatch, getState: () => InstallUpdateThunkState, extra: InstallUpdateThunkDeps) => {
        const payload = getAppUpdatePayload({
            status: installNow
                ? AppUpdateEventStatus.InstallAndRestart
                : AppUpdateEventStatus.InstallOnQuit,
            earlyAccessProgram: selectDesktopUpdateAllowPrerelease(getState()),
            updateInfo: selectDesktopUpdate(getState()).latest,
            isAutoUpdated: selectDesktopUpdateAutomaticUpdateEnabled(getState()),
        });

        extra.services.analytics.report({
            type: events.appUpdateEvent.name,
            payload,
        });

        // auto-updater is by default configured to update on quit via `autoUpdater.autoInstallEvent = 'onQuit'`
        if (installNow) {
            extra.services.desktopApi.installUpdate();
        } else {
            // To make sure, the update is installed on quit as it may have been disabled
            // by switching off the auto-update (silent-update)
            extra.services.desktopApi.setAutoInstallOnAppQuit();
        }
    };

type ErrorThunkState = DesktopUpdateRootState;

type ErrorThunkDeps = WithServices<DesktopAnalyticsDep>;

export const errorThunk =
    () => (dispatch: Dispatch, getState: () => ErrorThunkState, extra: ErrorThunkDeps) => {
        const { state, latest } = selectDesktopUpdate(getState());

        // Ignore displaying errors while checking
        if (state !== UpdateState.Checking) {
            dispatch(notificationsActions.addToast({ type: 'auto-updater-error', state }));

            const payload = getAppUpdatePayload({
                status: AppUpdateEventStatus.Error,
                earlyAccessProgram: selectDesktopUpdateAllowPrerelease(getState()),
                updateInfo: latest,
            });
            extra.services.analytics.report({
                type: events.appUpdateEvent.name,
                payload,
            });
        }

        dispatch(desktopUpdateActions.notAvailable());
    };
