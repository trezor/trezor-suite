import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    connectPopupActions,
    isDeviceReconnectError,
    selectConnectPopupCall,
} from '@suite-common/connect-popup';
// TODO fix deep import
// eslint-disable-next-line local-rules/no-package-deep-imports
import { type ConnectPopupCall } from '@suite-common/connect-popup/src/connectPopupTypes';
import {
    type DeviceRootState,
    selectDeviceButtonRequestsByPath,
    selectDevicePath,
    selectIsDeviceConnectedAndAuthorized,
    selectIsPortfolioTrackerDevice,
} from '@suite-common/device';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Box } from '@suite-native/atoms';
import { DeviceManager } from '@suite-native/device-manager';
import { Translation } from '@suite-native/intl';
import { Screen, useOnNavigationRemove } from '@suite-native/navigation';
import { ERRORS } from '@trezor/connect-common/src/constants';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { AddressConfirmationScreenContent } from '../components/AddressConfirmationScreenContent';
import { ConnectConfirmOnTrezor } from '../components/ConnectConfirmOnTrezor';
import { ConnectErrorMessage } from '../components/ConnectErrorMessage';
import { ConnectLoader } from '../components/ConnectLoader';
import { PermissionConfirmation } from '../components/PermissionConfirmation';
import { TxSimulation } from '../components/TxSimulation';
import { useFinishFailedCallOnRemove } from '../hooks/useFinishFailedCallOnRemove';

export const ConnectPopupScreen = () => {
    const navigation = useNavigation();

    const { dispatch } = useServices(injectDispatch);
    const deviceConnectedAndAuthorized = useSelector(selectIsDeviceConnectedAndAuthorized);
    const isPortfolioTrackerDevice = useSelector(selectIsPortfolioTrackerDevice);
    const validDevice = deviceConnectedAndAuthorized && !isPortfolioTrackerDevice;
    const discoveryActive = useSelector(selectHasRunningDiscovery);
    const popupCall = useSelector(selectConnectPopupCall);
    const buttonRequests = useSelector((state: DeviceRootState) =>
        selectDeviceButtonRequestsByPath(state, selectDevicePath(state)),
    );
    const [addressConfirmation, setAddressConfirmation] = useState<
        (ConnectPopupCall & { state: 'address-confirmation' }) | null
    >();

    useFinishFailedCallOnRemove();
    useOnNavigationRemove({
        // Close and Cancel have already rejected the call when they leave the screen, so it is
        // answered once.
        isEnabled:
            popupCall?.state === 'permission-request' ||
            popupCall?.state === 'tx-simulation' ||
            (popupCall?.state === 'address-confirmation' && !popupCall.exported),
        onRemoveAttempt: () => {
            dispatch(connectPopupActions.rejectPermissions(ERRORS.TypedError('Method_Cancel')));
        },
    });

    useEffect(() => {
        // Reset the popup call when the screen is mounted
        // Hold and restore address confirmation state during deep link callback
        if (popupCall?.state == 'address-confirmation') {
            setAddressConfirmation(popupCall);
        } else if (popupCall?.state != 'deeplink-callback') {
            // Any other state belongs to a later call, which must not bring these addresses back.
            setAddressConfirmation(null);
        }
        if (popupCall?.state == 'deeplink-callback' && addressConfirmation) {
            dispatch(connectPopupActions.confirmAddresses(addressConfirmation));
            setAddressConfirmation(null);
        } else if (
            (popupCall?.state == 'finished' || popupCall?.state == 'deeplink-callback') &&
            navigation.canGoBack()
        ) {
            // A finished call can move on to `deeplink-callback` before `finished` is rendered, e.g.
            // when the popup closes on a call that is still awaited by its deeplink.
            setAddressConfirmation(null);
            navigation.goBack();
        }
    }, [popupCall, navigation, addressConfirmation, dispatch]);

    // An error other than a device error ends the call, e.g. invalid params, so no device is waited
    // for.
    const isFinalError =
        popupCall?.state === 'error' ||
        (popupCall?.state === 'call-error' && !isDeviceReconnectError(popupCall.error.code));
    const isAddressConfirmation =
        !discoveryActive && validDevice && popupCall?.state === 'address-confirmation';
    const isLoading =
        !isFinalError &&
        (discoveryActive || !validDevice || !popupCall || popupCall.state === 'ongoing');
    const mainView = useMemo(() => {
        if (isFinalError) {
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

        // Only device errors get here. Some of them offer Retry.
        if (popupCall?.state === 'call-error') {
            return <ConnectErrorMessage />;
        }

        if (buttonRequests.length > 0) {
            return <ConnectConfirmOnTrezor />;
        }

        return (
            <ConnectLoader
                title={<Translation id="moduleConnectPopup.connectionStatus.loading" />}
            />
        );
    }, [isFinalError, validDevice, popupCall, discoveryActive, buttonRequests]);

    // The address confirmation has its own screen layout to show the confirm on Trezor sheet.
    if (isAddressConfirmation) {
        return <AddressConfirmationScreenContent />;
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
