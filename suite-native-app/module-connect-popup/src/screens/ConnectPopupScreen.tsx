import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { connectPopupActions, selectConnectPopupCall } from '@suite-common/connect-popup';
// TODO fix deep import
// eslint-disable-next-line local-rules/no-package-deep-imports
import { type ConnectPopupCall } from '@suite-common/connect-popup/src/connectPopupTypes';
import {
    type DeviceRootState,
    selectDeviceButtonRequestsByPath,
    selectDevicePath,
    selectIsDeviceConnectedAndAuthorized,
    selectIsPortfolioTrackerDevice,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Box } from '@suite-native/atoms';
import { DeviceManager } from '@suite-native/device-manager';
import { Translation } from '@suite-native/intl';
import { Screen } from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { AddressConfirmationScreenContent } from '../components/AddressConfirmationScreenContent';
import { ConnectConfirmOnTrezor } from '../components/ConnectConfirmOnTrezor';
import { ConnectErrorMessage } from '../components/ConnectErrorMessage';
import { ConnectLoader } from '../components/ConnectLoader';
import { PermissionConfirmation } from '../components/PermissionConfirmation';
import { TxSimulation } from '../components/TxSimulation';

export const ConnectPopupScreen = () => {
    const navigation = useNavigation();

    const { dispatch } = useServices(injectDispatch);
    // The validity checks follow the selection on purpose: the popup flows start each call on the
    // selected device, which the user switches in the device manager of this screen.
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceConnectedAndAuthorized = useSelector((state: DeviceRootState) =>
        selectIsDeviceConnectedAndAuthorized(state, selectedDeviceKey),
    );
    const isPortfolioTrackerDevice = useSelector((state: DeviceRootState) =>
        selectIsPortfolioTrackerDevice(state, selectedDeviceKey),
    );
    const validDevice = deviceConnectedAndAuthorized && !isPortfolioTrackerDevice;
    const discoveryActive = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, selectedDeviceKey),
    );
    const popupCall = useSelector(selectConnectPopupCall);
    // A running call names its device, so its button requests are read from that device even
    // when the selection moves meanwhile.
    const buttonRequests = useSelector((state: DeviceRootState) =>
        selectDeviceButtonRequestsByPath(
            state,
            popupCall?.devicePath ?? selectDevicePath(state, selectedDeviceKey),
        ),
    );
    const [addressConfirmation, setAddressConfirmation] = useState<
        (ConnectPopupCall & { state: 'address-confirmation' }) | null
    >();

    useEffect(() => {
        // Reset the popup call when the screen is mounted
        // Hold and restore address confirmation state during deep link callback
        if (popupCall?.state == 'address-confirmation') {
            setAddressConfirmation(popupCall);
        }
        if (popupCall?.state == 'deeplink-callback' && addressConfirmation) {
            dispatch(connectPopupActions.confirmAddresses(addressConfirmation));
            setAddressConfirmation(null);
        }
        // If the popup call is finished we can exit the screen
        if (popupCall?.state == 'finished' && navigation.canGoBack()) {
            setAddressConfirmation(null);
            navigation.goBack();
        }
    }, [popupCall, navigation, addressConfirmation, dispatch]);

    const isAddressConfirmation =
        !discoveryActive && validDevice && popupCall?.state === 'address-confirmation';
    const isLoading =
        discoveryActive || !validDevice || !popupCall || popupCall.state === 'ongoing';
    const mainView = useMemo(() => {
        if (discoveryActive) {
            return (
                <ConnectLoader
                    title={
                        <Translation id="moduleConnectPopup.connectionStatus.discoveryRunning" />
                    }
                />
            );
        }

        if (!validDevice) {
            return (
                <ConnectLoader
                    title={<Translation id="moduleConnectPopup.errors.deviceNotConnected" />}
                />
            );
        }

        if (popupCall?.state === 'permission-request') {
            return <PermissionConfirmation />;
        }

        if (popupCall?.state === 'tx-simulation') {
            return <TxSimulation />;
        }

        if (popupCall?.state === 'call-error' || popupCall?.state === 'error') {
            return <ConnectErrorMessage deviceKey={selectedDeviceKey} />;
        }

        if (buttonRequests.length > 0) {
            return <ConnectConfirmOnTrezor />;
        }

        return (
            <ConnectLoader
                title={<Translation id="moduleConnectPopup.connectionStatus.loading" />}
            />
        );
    }, [validDevice, popupCall, discoveryActive, buttonRequests, selectedDeviceKey]);

    // The address confirmation has its own screen layout to show the confirm on Trezor sheet.
    if (isAddressConfirmation) {
        return <AddressConfirmationScreenContent deviceKey={selectedDeviceKey} />;
    }

    return (
        <Screen>
            <Box>
                <DeviceManager />
            </Box>

            <Box
                paddingTop="sp16"
                flex={1}
                justifyContent={isLoading ? 'center' : 'flex-start'}
                alignItems={isLoading ? 'center' : 'stretch'}
            >
                {mainView}
            </Box>
        </Screen>
    );
};
