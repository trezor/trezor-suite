import { type JSX, useCallback, useEffect } from 'react';
import { useSelector } from 'react-redux';

import { AppUpdateEventStatus, events, injectDesktopAnalytics } from '@suite/analytics';
import { injectDesktopApi } from '@suite/desktop-app-api';
import {
    UpdateState,
    availableThunk,
    desktopUpdateActions,
    errorThunk,
    getAppUpdatePayload,
    notAvailableThunk,
    notSupportedThunk,
    readyThunk,
    selectDesktopUpdate,
    selectDesktopUpdateAllowPrerelease,
    selectDesktopUpdateEnabled,
    selectDesktopUpdateProgress,
    selectIsDesktopUpdateModalVisible,
    selectIsDesktopVersionInfoModalVisible,
} from '@suite/desktop-update';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { isArrayMember } from '@trezor/utils';

import { Available } from './DesktopUpdater/Available';
import { Downloading } from './DesktopUpdater/Downloading';
import { EarlyAccessDisable } from './DesktopUpdater/EarlyAccessDisable';
import { EarlyAccessEnable } from './DesktopUpdater/EarlyAccessEnable';
import { JustUpdated } from './DesktopUpdater/JustUpdated';
import { Ready } from './DesktopUpdater/Ready';

// incidentally the same UI is used, but if they diverge in the future, we can change it here
const VersionInfoModal = JustUpdated;

const alwaysOpenStates = [
    // Allow to open Early Access model even after updater error (when desktopUpdate.latest is undefined).
    UpdateState.EarlyAccessDisable,
    UpdateState.EarlyAccessEnable,
] satisfies UpdateState[];

export const DesktopUpdater = () => {
    const desktopUpdate = useSelector(selectDesktopUpdate);
    const isDesktopUpdateEnabled = useSelector(selectDesktopUpdateEnabled);
    const allowPrerelease = useSelector(selectDesktopUpdateAllowPrerelease);
    const progress = useSelector(selectDesktopUpdateProgress);
    const isModalVisible = useSelector(selectIsDesktopUpdateModalVisible);
    const isVersionInfoModalVisible = useSelector(selectIsDesktopVersionInfoModalVisible);
    const { desktopApi, analytics, dispatch } = useServices(
        injectDesktopAnalytics,
        injectDispatch,
        injectDesktopApi,
    );
    const desktopUpdateState = desktopUpdate.state;

    useEffect(() => {
        desktopApi.on('update/allow-prerelease', params =>
            dispatch(desktopUpdateActions.allowPrerelease(params)),
        );
        desktopApi.on('update/set-automatic-update-enabled', isEnabled =>
            dispatch(desktopUpdateActions.setAutomaticUpdates({ isEnabled })),
        );

        let checkForUpdatesInterval: ReturnType<typeof setInterval> | undefined;

        if (isDesktopUpdateEnabled) {
            desktopApi.on('update/checking', () => dispatch(desktopUpdateActions.checking()));
            desktopApi.on('update/available', params => dispatch(availableThunk(params)));
            desktopApi.on('update/not-available', params => dispatch(notAvailableThunk(params)));
            desktopApi.on('update/not-supported', params => dispatch(notSupportedThunk(params)));
            desktopApi.on('update/downloaded', params => dispatch(readyThunk(params)));
            desktopApi.on('update/downloading', params =>
                dispatch(desktopUpdateActions.downloading(params)),
            );
            desktopApi.on('update/error', () => dispatch(errorThunk()));

            // Initial check for updates
            desktopApi.checkForUpdates({ isManual: false });
            // Check for updates every hour
            checkForUpdatesInterval = setInterval(
                () => {
                    desktopApi.checkForUpdates({ isManual: false });
                },
                60 * 60 * 1000,
            );
        }

        return () => {
            clearInterval(checkForUpdatesInterval);
            desktopApi.removeAllListeners('update/allow-prerelease');
            desktopApi.removeAllListeners('update/set-automatic-update-enabled');
            desktopApi.removeAllListeners('update/checking');
            desktopApi.removeAllListeners('update/available');
            desktopApi.removeAllListeners('update/not-available');
            desktopApi.removeAllListeners('update/not-supported');
            desktopApi.removeAllListeners('update/downloaded');
            desktopApi.removeAllListeners('update/downloading');
            desktopApi.removeAllListeners('update/error');
        };
    }, [desktopApi, isDesktopUpdateEnabled, dispatch]);

    const hideWindow = useCallback(() => {
        dispatch(desktopUpdateActions.setIsUpdateModalVisible(false));

        const payload = getAppUpdatePayload({
            status: AppUpdateEventStatus.Closed,
            earlyAccessProgram: allowPrerelease,
            updateInfo: desktopUpdate.latest,
        });

        analytics.report({
            type: events.appUpdateEvent.name,
            payload,
        });
    }, [dispatch, allowPrerelease, desktopUpdate.latest, analytics]);

    const hideVersionInfoModal = () => {
        dispatch(desktopUpdateActions.setIsVersionInfoModalVisible(false));
    };

    if (isVersionInfoModalVisible) {
        return <VersionInfoModal onCancel={hideVersionInfoModal} />;
    }

    const isUpdateInfoAvailable = desktopUpdate.latest !== undefined;
    const isAlwaysOpenState = isArrayMember(desktopUpdateState, alwaysOpenStates);
    const isVisible = isModalVisible && (isAlwaysOpenState || isUpdateInfoAvailable);

    const updateModalMap: Record<UpdateState, JSX.Element | null> = {
        'early-access-disable': <EarlyAccessDisable hideWindow={hideWindow} />,
        'early-access-enable': <EarlyAccessEnable hideWindow={hideWindow} />,
        'just-updated': <JustUpdated onCancel={hideWindow} />,
        'not-available': null,
        'not-supported': null,
        available: <Available onCancel={hideWindow} latest={desktopUpdate.latest} />,
        checking: null,
        downloading: <Downloading hideWindow={hideWindow} progress={progress} />,
        ready: <Ready hideWindow={hideWindow} />,
    };

    if (!isVisible) return null;

    return updateModalMap[desktopUpdateState];
};
