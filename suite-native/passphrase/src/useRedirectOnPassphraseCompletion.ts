import { useEffect } from 'react';
import { useSelector, useStore } from 'react-redux';

import { useRoute } from '@react-navigation/native';

import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type DiscoveryRootState,
    cancelDiscoveryThunk,
    selectDiscoveryByDevicePath,
} from '@suite-common/wallet-core';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { useNavigateToInitialScreen } from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import {
    selectHasPassphraseError,
    selectHasVerificationCancelledError,
    selectPassphraseDiscoveryCompleted,
} from './passphraseSelectors';

export const useRedirectOnPassphraseCompletion = (deviceKey: DeviceKey | undefined) => {
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));

    const passphraseDiscoveryCompleted = useSelector(
        (state: DiscoveryRootState & DeviceRootState) =>
            selectPassphraseDiscoveryCompleted(state, deviceKey),
    );
    const hasPassphraseError = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasPassphraseError(state, deviceKey),
    );
    const hasVerificationCancelledError = useSelector(
        (state: DiscoveryRootState & DeviceRootState) =>
            selectHasVerificationCancelledError(state, deviceKey),
    );
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);
    const store = useStore();
    const navigateToInitialScreen = useNavigateToInitialScreen();

    const route = useRoute();

    useEffect(() => {
        // If there is passphrase error, we don't want to go back, but handle errors through alerts within the flow
        if (passphraseDiscoveryCompleted && !hasPassphraseError) {
            navigateToInitialScreen();

            const discovery = selectDiscoveryByDevicePath(
                store.getState() as DiscoveryRootState,
                device?.path,
            );
            if (discovery) {
                analytics.report({
                    type: events.passphraseFlowFinishedEvent.name,
                    payload: { isEmptyWallet: !discovery.hasLoadedAnyNonEmptyAccount },
                });
            }
        }
    }, [
        passphraseDiscoveryCompleted,
        hasPassphraseError,
        navigateToInitialScreen,
        store,
        device?.path,
        analytics,
    ]);

    useEffect(() => {
        if (hasPassphraseError) {
            navigateToInitialScreen();
        }
    }, [hasPassphraseError, navigateToInitialScreen]);

    useEffect(() => {
        // User has canceled the authorization process on device (authorizeDeviceThunk rejects with auth-failed error)
        if (hasVerificationCancelledError && device) {
            analytics.report({
                type: events.passphraseExitEvent.name,
                payload: { screen: route.name },
            });
            dispatch(cancelDiscoveryThunk(device));
            navigateToInitialScreen();
        }
    }, [
        dispatch,
        hasVerificationCancelledError,
        navigateToInitialScreen,
        route.name,
        device,
        analytics,
    ]);
};
