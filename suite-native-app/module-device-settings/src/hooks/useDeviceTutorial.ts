import { useCallback } from 'react';

import { useNavigation } from '@react-navigation/native';

import { showDeviceTutorialThunk } from '@suite-common/wallet-core';
import { useDeviceReadyEvents } from '@suite-native/device-authorization';
import { requestPrioritizedDeviceAccess } from '@suite-native/device-mutex';
import { useTranslate } from '@suite-native/intl';
import {
    type DeviceSettingsStackParamList,
    DeviceSettingsStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { useToast } from '@suite-native/toasts';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type NavigationProps = StackNavigationProps<
    DeviceSettingsStackParamList,
    DeviceSettingsStackRoutes.DeviceTutorialStack
>;

export const useDeviceTutorial = () => {
    const navigation = useNavigation<NavigationProps>();
    const { dispatch } = useServices(injectDispatch);
    const { waitForDevice } = useDeviceReadyEvents();

    const { showToast } = useToast();
    const { translate } = useTranslate();

    const startDeviceTutorial = useCallback(async () => {
        navigation.navigate(DeviceSettingsStackRoutes.DeviceTutorialStack);

        const isDeviceReady = await waitForDevice();
        if (!isDeviceReady) {
            return;
        }

        const result = await requestPrioritizedDeviceAccess(() =>
            dispatch(showDeviceTutorialThunk({ source: 'settings' })).unwrap(),
        );

        if (!result.success || result.payload === 'failed') {
            showToast({ intent: 'critical', message: translate('generic.unknownError') });
        }

        navigation.goBack();
    }, [navigation, waitForDevice, dispatch, showToast, translate]);

    return { startDeviceTutorial };
};
