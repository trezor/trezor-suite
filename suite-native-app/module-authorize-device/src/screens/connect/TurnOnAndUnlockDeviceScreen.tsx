import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { useSelector } from 'react-redux';

import { useFocusEffect, useIsFocused, useNavigation, useRoute } from '@react-navigation/native';

import { useAlert } from '@suite-native/alerts';
import {
    injectBluetoothAlerts,
    injectBluetoothService,
    selectBluetoothAdapterStatus,
    selectHasKnownBluetoothDevices,
    selectNearbyPairableBluetoothDevices,
} from '@suite-native/bluetooth';
import { TurnOnAndUnlockDeviceScreenContent } from '@suite-native/device';
import { Translation } from '@suite-native/intl';
import {
    type AuthorizeDeviceStackParamList,
    AuthorizeDeviceStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';

import { getPairingCancelAction } from './getPairingCancelAction';
import { initialDeviceListState, shouldOpenDeviceList } from './shouldOpenDeviceList';
import { BluetoothPairingAnimation } from '../../components/connect/BluetoothPairingAnimation';
import { BluetoothPairingSettings } from '../../components/connect/BluetoothPairingSettings';
import { ConnectDeviceScreen } from '../../components/connect/ConnectDeviceScreen';
import { HINTS_ALERT_DELAY } from '../../constants';

type NavigationProps = StackNavigationProps<
    AuthorizeDeviceStackParamList,
    AuthorizeDeviceStackRoutes.TurnOnAndUnlockDevice
>;

const cancelPairing = (navigation: NavigationProps, pairingRouteKey: string) => {
    const action = getPairingCancelAction(navigation.getState(), pairingRouteKey);
    if (action.type === 'closeStack') {
        navigation.getParent()?.goBack();
    } else if (action.type === 'pop') {
        navigation.pop(action.count);
    }
};

export const TurnOnAndUnlockDeviceScreen = () => {
    const { showAlert, hideAlert } = useAlert();
    const navigation = useNavigation<NavigationProps>();
    const { key: routeKey } = useRoute();
    const isFocused = useIsFocused();

    const bluetoothAdapterStatus = useSelector(selectBluetoothAdapterStatus);
    const hasKnownBluetoothDevices = useSelector(selectHasKnownBluetoothDevices);
    const nearbyPairableBluetoothDevices = useSelector(selectNearbyPairableBluetoothDevices);

    const navigateToRemoveBluetoothDeviceScreen = useCallback(() => {
        navigation.replace(AuthorizeDeviceStackRoutes.RemoveBluetoothDevice);
    }, [navigation]);

    const showBluetoothPairingSettingsAlert = useCallback(() => {
        setTimeout(
            () =>
                showAlert({
                    type: 'bluetoothPairing',
                    title: (
                        <Translation id="moduleConnectDevice.helpModal.pairing.settings.title" />
                    ),
                    description: (
                        <Translation id="moduleConnectDevice.helpModal.pairing.settings.description" />
                    ),
                    primaryButtonTitle: (
                        <Translation id="moduleConnectDevice.helpModal.pairing.settings.pairAgainButton" />
                    ),
                    primaryButtonColorProps: { intent: 'info', priority: 'primary' },
                    onPressPrimaryButton: navigateToRemoveBluetoothDeviceScreen,
                    secondaryButtonTitle: <Translation id="generic.buttons.cancel" />,
                    secondaryButtonColorProps: { intent: 'info', priority: 'secondary' },
                    onPressSecondaryButton: navigation.goBack,
                    appendix: <BluetoothPairingSettings />,
                }),
            1, // ensures the previous alert disappears first
        );
    }, [showAlert, navigateToRemoveBluetoothDeviceScreen, navigation]);

    const showBluetoothPairingHintsAlert = useCallback(() => {
        if (hasKnownBluetoothDevices) {
            showAlert({
                type: 'bluetoothPairing',
                title: <Translation id="moduleConnectDevice.helpModal.pairing.hints.title" />,
                description: (
                    <Translation id="moduleConnectDevice.helpModal.pairing.hints.description" />
                ),
                primaryButtonTitle: (
                    <Translation id="moduleConnectDevice.helpModal.pairing.hints.stillNotWorkingButton" />
                ),
                primaryButtonColorProps: { intent: 'info', priority: 'primary' },
                onPressPrimaryButton: showBluetoothPairingSettingsAlert,
                secondaryButtonTitle: <Translation id="generic.buttons.cancel" />,
                secondaryButtonColorProps: { intent: 'info', priority: 'secondary' },
                onPressSecondaryButton: navigation.goBack,
                appendix: <BluetoothPairingAnimation />,
            });
        } else {
            showAlert({
                type: 'bluetoothPairing',
                title: <Translation id="moduleConnectDevice.helpModal.pairing.hints.title" />,
                description: (
                    <Translation id="moduleConnectDevice.helpModal.pairing.hints.description" />
                ),
                primaryButtonTitle: <Translation id="generic.buttons.cancel" />,
                primaryButtonColorProps: { intent: 'info', priority: 'secondary' },
                onPressPrimaryButton: navigation.goBack,
                appendix: <BluetoothPairingAnimation />,
            });
        }
    }, [showAlert, hasKnownBluetoothDevices, showBluetoothPairingSettingsAlert, navigation]);

    useFocusEffect(
        useCallback(() => {
            if (bluetoothAdapterStatus !== 'enabled') {
                return;
            }

            const timeoutId = setTimeout(showBluetoothPairingHintsAlert, HINTS_ALERT_DELAY);

            return () => {
                clearTimeout(timeoutId);
                hideAlert('bluetoothPairing');
            };
        }, [bluetoothAdapterStatus, showBluetoothPairingHintsAlert, hideAlert]),
    );

    const deviceListStateRef = useRef(initialDeviceListState);
    useEffect(() => {
        const { shouldOpen, state } = shouldOpenDeviceList({
            isFocused,
            pairableDeviceIds: nearbyPairableBluetoothDevices.map(({ id }) => id),
            state: deviceListStateRef.current,
        });
        deviceListStateRef.current = state;
        if (shouldOpen) navigation.navigate(AuthorizeDeviceStackRoutes.ConnectBluetoothDevice);
    }, [isFocused, nearbyPairableBluetoothDevices, navigation]);

    // This screen owns pairing even while the device list is on top of it.
    const { bluetoothService, bluetoothAlerts } = useServices(
        injectBluetoothService,
        injectBluetoothAlerts,
    );
    useEffect(
        () =>
            bluetoothService.startPairing(status =>
                bluetoothAlerts.showPairingStatus(status, () =>
                    cancelPairing(navigation, routeKey),
                ),
            ),
        [bluetoothService, bluetoothAlerts, navigation, routeKey],
    );

    return (
        <ConnectDeviceScreen closeActionType={Platform.select({ android: 'back' })}>
            <TurnOnAndUnlockDeviceScreenContent />
        </ConnectDeviceScreen>
    );
};
