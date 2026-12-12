import { Platform } from 'react-native';
import { openSettings } from 'react-native-permissions';

import { useNavigation } from '@react-navigation/native';

import { bluetoothActions } from '@suite-common/bluetooth';
import { useAlert } from '@suite-native/alerts';
import { useTranslate } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { openBluetoothSettings, openLocationServicesSettings } from '../bluetoothSettings';
import { SystemUnpairingAlertIosInstructions } from '../components/SystemUnpairingAlertIosInstructions';
import { type PairingStatus, injectBluetoothService } from '../createBluetoothService';

const isIos = Platform.OS === 'ios';

export const useBluetoothAlerts = () => {
    const { showAlert, hideAlert } = useAlert();
    const { translate } = useTranslate();
    const navigation = useNavigation();
    const { bluetoothService, dispatch } = useServices(injectBluetoothService, injectDispatch);

    const showPairingFailedAlert = () => {
        showAlert({
            title: translate('bluetooth.alerts.pairingFailed.title'),
            description: translate('bluetooth.alerts.pairingFailed.description'),
            ...(isIos
                ? {
                      appendix: <SystemUnpairingAlertIosInstructions />,
                      primaryButtonTitle: translate('generic.buttons.gotIt'),
                  }
                : {
                      primaryButtonTitle: translate('bluetooth.alerts.pairingFailed.primaryButton'),
                      onPressPrimaryButton: openBluetoothSettings,
                      secondaryButtonTitle: translate(
                          'bluetooth.alerts.pairingFailed.secondaryButton',
                      ),
                  }),
        });
    };

    const showSystemUnpairingAlert = () => {
        const dismiss = () => {
            dispatch(bluetoothActions.setIsDeviceOsUnpairingRequired(false));
        };
        showAlert({
            title: translate('bluetooth.alerts.systemUnpairing.title'),
            description: translate('bluetooth.alerts.systemUnpairing.description'),
            ...(isIos
                ? {
                      textAlign: 'left' as const,
                      appendix: <SystemUnpairingAlertIosInstructions />,
                      primaryButtonTitle: translate('generic.buttons.gotIt'),
                      onPressPrimaryButton: dismiss,
                  }
                : {
                      primaryButtonTitle: translate(
                          'bluetooth.alerts.systemUnpairing.primaryButton',
                      ),
                      onPressPrimaryButton: () => {
                          dismiss();
                          openBluetoothSettings();
                      },
                      secondaryButtonTitle: translate(
                          'bluetooth.alerts.systemUnpairing.secondaryButton',
                      ),
                      onPressSecondaryButton: dismiss,
                  }),
        });
    };

    const showPairingStatus = (status: PairingStatus) => {
        if (status === 'denied') {
            showAlert({
                type: 'bluetoothAdapter',
                title: translate('bluetooth.alerts.permissionDenied.title'),
                description: translate('bluetooth.alerts.permissionDenied.description'),
                primaryButtonTitle: translate('bluetooth.alerts.permissionDenied.primaryButton'),
                onPressPrimaryButton: bluetoothService.requestPermission,
                secondaryButtonTitle: translate('generic.buttons.cancel'),
                onPressSecondaryButton: navigation.goBack,
            });
        } else if (status === 'blocked') {
            showAlert({
                type: 'bluetoothAdapter',
                title: translate('bluetooth.alerts.permissionBlocked.title'),
                description: translate('bluetooth.alerts.permissionBlocked.description'),
                primaryButtonTitle: translate('bluetooth.alerts.permissionBlocked.primaryButton'),
                onPressPrimaryButton: openSettings,
                secondaryButtonTitle: translate('generic.buttons.cancel'),
                onPressSecondaryButton: navigation.goBack,
            });
        } else if (status === 'disabled') {
            showAlert({
                type: 'bluetoothAdapter',
                title: translate('bluetooth.alerts.adapterDisabled.title'),
                ...(isIos
                    ? {
                          description: translate(
                              'bluetooth.alerts.adapterDisabled.description.ios',
                          ),
                          primaryButtonTitle: translate('generic.buttons.gotIt'),
                      }
                    : {
                          description: translate(
                              'bluetooth.alerts.adapterDisabled.description.android',
                          ),
                          primaryButtonTitle: translate(
                              'bluetooth.alerts.adapterDisabled.primaryButton',
                          ),
                          onPressPrimaryButton: openBluetoothSettings,
                          secondaryButtonTitle: translate('generic.buttons.cancel'),
                          onPressSecondaryButton: navigation.goBack,
                      }),
            });
        } else if (status === 'enabled') {
            hideAlert('bluetoothAdapter');
        } else if (status === 'location-disabled') {
            showAlert({
                title: translate('bluetooth.alerts.locationServicesDisabled.title'),
                description: translate('bluetooth.alerts.locationServicesDisabled.description'),
                primaryButtonTitle: translate(
                    'bluetooth.alerts.locationServicesDisabled.primaryButton',
                ),
                onPressPrimaryButton: openLocationServicesSettings,
                secondaryButtonTitle: translate('generic.buttons.cancel'),
                onPressSecondaryButton: navigation.goBack,
            });
        }
    };

    return {
        showPairingStatus,
        showPairingFailedAlert,
        showSystemUnpairingAlert,
    };
};
