import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    connectPopupActions,
    isDeviceReconnectError,
    selectConnectPopupCall,
    selectConnectPopupDisplayDevice,
} from '@suite-common/connect-popup';
// TODO fix deep import
// eslint-disable-next-line local-rules/no-package-deep-imports
import { type ConnectPopupCall } from '@suite-common/connect-popup/src/connectPopupTypes';
import {
    type DeviceRootState,
    PORTFOLIO_TRACKER_DEVICE_ID,
    selectDeviceButtonRequestsByPath,
    selectSelectedDevice,
} from '@suite-common/device';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Box } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { Screen } from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { AddressConfirmationScreenContent } from '../components/AddressConfirmationScreenContent';
import { ConnectConfirmOnTrezor } from '../components/ConnectConfirmOnTrezor';
import { ConnectErrorMessage } from '../components/ConnectErrorMessage';
import { ConnectHeader } from '../components/ConnectHeader';
import { ConnectLoader } from '../components/ConnectLoader';
import { PermissionConfirmation } from '../components/PermissionConfirmation';
import { TxSimulation } from '../components/TxSimulation';

export const ConnectPopupScreen = () => {
    const navigation = useNavigation();

    const { dispatch } = useServices(injectDispatch);
    const displayDevice = useSelector(selectConnectPopupDisplayDevice);
    const selectedDevice = useSelector(selectSelectedDevice);
    // The wallet of the call, or the selected one while the wallet the caller named is not found.
    const device = displayDevice ?? selectedDevice;
    const validDevice =
        !!device?.state && !!device.features && device.id !== PORTFOLIO_TRACKER_DEVICE_ID;
    const discoveryActive = useSelector(selectHasRunningDiscovery);
    const popupCall = useSelector(selectConnectPopupCall);
    const hasButtonRequests =
        useSelector((state: DeviceRootState) =>
            selectDeviceButtonRequestsByPath(state, device?.path),
        ).length > 0;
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

    // An error other than a device error ends the call, e.g. a wallet the caller named is not in
    // Suite, so no device is waited for.
    const isAnsweredError =
        popupCall?.state === 'error' ||
        (popupCall?.state === 'call-error' && !isDeviceReconnectError(popupCall.error.code));
    const isAddressConfirmation =
        !discoveryActive && validDevice && popupCall?.state === 'address-confirmation';
    const isLoading =
        !isAnsweredError &&
        (discoveryActive || !validDevice || !popupCall || popupCall.state === 'ongoing');
    const mainView = useMemo(() => {
        if (isAnsweredError) {
            return <ConnectErrorMessage />;
        }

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

        // A device error, after which the user can retry.
        if (popupCall?.state === 'call-error') {
            return <ConnectErrorMessage />;
        }

        if (hasButtonRequests) {
            return <ConnectConfirmOnTrezor />;
        }

        return (
            <ConnectLoader
                title={<Translation id="moduleConnectPopup.connectionStatus.loading" />}
            />
        );
    }, [isAnsweredError, validDevice, popupCall, discoveryActive, hasButtonRequests]);

    // The address confirmation has its own screen layout to show the confirm on Trezor sheet.
    if (isAddressConfirmation) {
        return <AddressConfirmationScreenContent />;
    }

    return (
        <Screen>
            <ConnectHeader />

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
