import {
    defaultEarnYieldWorkerBaseUrl,
    earnYieldWorkerBaseUrl,
} from '@suite-common/earn-stablecoin-api';
import {
    defaultEarnStakingWorkerBaseUrl,
    earnStakingWorkerBaseUrl,
} from '@suite-common/earn-staking-api';
import {
    type InitMessageSystemThunkDeps,
    type MessageSystemRootState,
    initMessageSystemThunk,
    prepareCachedEnvData,
} from '@suite-common/message-system';
import {
    type InitPresenceDetectionThunkDeps,
    type InitPresenceDetectionThunkState,
    initPresenceDetectionThunk,
} from '@suite-common/regions';
import {
    type ConfigureBlockchainThunkDeps,
    type ConfigureBlockchainThunkState,
    type CreateImportedDeviceThunkState,
    configureBlockchainThunk,
    createImportedDeviceThunk,
    initDevicesThunk,
} from '@suite-common/wallet-core';
import {
    type InitAnalyticsThunkDeps,
    type InitAnalyticsThunkState,
    initAnalyticsThunk,
} from '@suite-native/analytics-redux';
import {
    type SettingsSliceRootState,
    selectEarnStakingWorkerBaseUrl,
    selectEarnYieldWorkerBaseUrl,
    selectIsOnboardingFinished,
} from '@suite-native/settings';
import { setIsAppBootstrapped } from '@suite-native-app/state';
import { createThunk } from '@trezor/redux-utils';

import { APP_INIT_ACTION_PREFIX } from './appInitConstants';
import {
    type PostOnboardingInitThunkDeps,
    type PostOnboardingInitThunkState,
    postOnboardingInitThunk,
} from './postOnboardingInitThunk';

export type ApplicationInitThunkState = SettingsSliceRootState &
    MessageSystemRootState &
    InitAnalyticsThunkState &
    CreateImportedDeviceThunkState &
    ConfigureBlockchainThunkState &
    InitPresenceDetectionThunkState &
    PostOnboardingInitThunkState;

export type ApplicationInitThunkDeps = InitMessageSystemThunkDeps &
    InitAnalyticsThunkDeps &
    ConfigureBlockchainThunkDeps &
    InitPresenceDetectionThunkDeps &
    PostOnboardingInitThunkDeps;

export const applicationInitThunk = createThunk<
    void,
    void,
    { state: ApplicationInitThunkState; extra: ApplicationInitThunkDeps }
>(`${APP_INIT_ACTION_PREFIX}/applicationInitThunk`, async (_, { dispatch, getState }) => {
    await prepareCachedEnvData();

    // Apply the earn worker base URLs from debug settings (or the defaults for this build).
    earnYieldWorkerBaseUrl.set(
        selectEarnYieldWorkerBaseUrl(getState()) ?? defaultEarnYieldWorkerBaseUrl,
    );
    earnStakingWorkerBaseUrl.set(
        selectEarnStakingWorkerBaseUrl(getState()) ?? defaultEarnStakingWorkerBaseUrl,
    );

    dispatch(initAnalyticsThunk());
    dispatch(initMessageSystemThunk());
    dispatch(initPresenceDetectionThunk());

    // Select the latest remembered device or Portfolio Tracker device.
    await dispatch(initDevicesThunk());
    await dispatch(createImportedDeviceThunk());

    // Home can call the backends before Connect is initialized, so they are configured before it
    // renders.
    const configureBlockchainResult = await dispatch(configureBlockchainThunk());
    if (configureBlockchainThunk.rejected.match(configureBlockchainResult)) {
        // The error can carry custom backend URLs, so only the reason goes to Sentry.
        console.error('Blockchain configuration failed');
    }

    if (selectIsOnboardingFinished(getState())) {
        // Keep app bootstrap unblocked while post-onboarding initialization continues.
        void dispatch(postOnboardingInitThunk());
    }

    dispatch(setIsAppBootstrapped(true));
});
