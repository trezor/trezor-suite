import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useFocusEffect } from '@react-navigation/native';

import { type DeviceRootState } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { useAlert } from '@suite-native/alerts';
import {
    DeviceAuthorizationStep,
    selectDeviceAuthorizationStep,
} from '@suite-native/device-authorization';
import { useTranslate } from '@suite-native/intl';
import { useNavigateToInitialScreen } from '@suite-native/navigation';
import { selectHasPassphraseIncorrectError } from '@suite-native/passphrase';

export const useHandleNavigateToInitialScreenOnIdle = (deviceKey: DeviceKey | undefined) => {
    const deviceAuthorizationStep = useSelector(selectDeviceAuthorizationStep);
    const navigateToInitialScreen = useNavigateToInitialScreen();
    const hasPassphraseIncorrectError = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasPassphraseIncorrectError(state, deviceKey),
    );
    const isDiscoveryRunning = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, deviceKey),
    );
    const { showAlert } = useAlert();
    const { translate } = useTranslate();

    useFocusEffect(
        useCallback(() => {
            if (deviceAuthorizationStep === DeviceAuthorizationStep.Idle && !isDiscoveryRunning) {
                if (hasPassphraseIncorrectError) {
                    showAlert({
                        title: translate('modulePassphrase.featureAuthorizationError'),
                        pictogramVariant: 'critical',
                        primaryButtonTitle: translate('generic.buttons.close'),
                        primaryButtonColorProps: { intent: 'critical', priority: 'primary' },
                        onPressPrimaryButton: navigateToInitialScreen,
                    });
                } else {
                    navigateToInitialScreen();
                }
            }
        }, [
            deviceAuthorizationStep,
            hasPassphraseIncorrectError,
            isDiscoveryRunning,
            navigateToInitialScreen,
            showAlert,
            translate,
        ]),
    );
};
