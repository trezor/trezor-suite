import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type DiscoveryRootState,
    cancelDiscoveryForRestartThunk,
    cancelDiscoveryThunk,
    runDiscoveryThunk,
    startDiscoveryThunk,
} from '@suite-common/wallet-core';
import { useAlert } from '@suite-native/alerts';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { Translation } from '@suite-native/intl';
import {
    type AuthorizeDeviceStackParamList,
    AuthorizeDeviceStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackToStackCompositeNavigationProps,
    useNavigateToInitialScreen,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { selectHasPassphraseMismatchError } from '../passphraseSelectors';

type NavigationProp = StackToStackCompositeNavigationProps<
    AuthorizeDeviceStackParamList,
    AuthorizeDeviceStackRoutes.PassphraseForm,
    RootStackParamList
>;

type PassphraseMismatchAlertProps = {
    deviceKey: DeviceKey | undefined;
    children?: React.ReactNode;
};

export const PassphraseMismatchAlert = ({ deviceKey, children }: PassphraseMismatchAlertProps) => {
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);
    const navigation = useNavigation<NavigationProp>();
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const navigateToInitialScreen = useNavigateToInitialScreen();

    const { showAlert } = useAlert();

    const hasPassphraseMismatchError = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasPassphraseMismatchError(state, deviceKey),
    );

    useEffect(() => {
        // Wrong passphrase was entered during verifying empty wallet
        if (hasPassphraseMismatchError) {
            analytics.report({ type: events.passphraseMismatchEvent.name });
            showAlert({
                title: (
                    <Translation id="modulePassphrase.emptyPassphraseWallet.verifyEmptyWallet.passphraseMismatchAlert.title" />
                ),
                description: (
                    <Translation id="modulePassphrase.emptyPassphraseWallet.verifyEmptyWallet.passphraseMismatchAlert.description" />
                ),
                primaryButtonTitle: (
                    <Translation id="modulePassphrase.emptyPassphraseWallet.verifyEmptyWallet.passphraseMismatchAlert.primaryButton" />
                ),
                onPressPrimaryButton: () => {
                    if (!device) return;

                    dispatch(cancelDiscoveryForRestartThunk(device));
                    dispatch(
                        startDiscoveryThunk({
                            device,
                            trigger: 'add-wallet',
                            isAddingHiddenWallet: true,
                            isAddingExistingWallet: false,
                        }),
                    );
                    dispatch(runDiscoveryThunk({ device }));
                    navigation.navigate(RootStackRoutes.AuthorizeDeviceStack, {
                        screen: AuthorizeDeviceStackRoutes.PassphraseForm,
                    });
                },
                primaryButtonColorProps: { intent: 'critical', priority: 'primary' },
                secondaryButtonTitle: (
                    <Translation id="modulePassphrase.emptyPassphraseWallet.verifyEmptyWallet.passphraseMismatchAlert.secondaryButton" />
                ),
                onPressSecondaryButton: () => {
                    if (!device) return;
                    dispatch(cancelDiscoveryThunk(device));
                    navigateToInitialScreen();

                    analytics.report({
                        type: events.passphraseExitEvent.name,
                        payload: { screen: AuthorizeDeviceStackRoutes.PassphraseConfirmOnTrezor },
                    });
                },
                secondaryButtonColorProps: { intent: 'critical', priority: 'secondary' },
                pictogramVariant: 'critical',
            });
        }
    }, [
        device,
        dispatch,
        hasPassphraseMismatchError,
        analytics,
        navigateToInitialScreen,
        navigation,
        showAlert,
    ]);

    return children ?? null;
};
