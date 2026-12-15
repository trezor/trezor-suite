import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { events } from '@suite-common/analytics';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { injectNativeAnalytics } from '@suite-native/analytics';
import { useForm, useWatch } from '@suite-native/forms';
import { useTranslate } from '@suite-native/intl';
import {
    type DeviceNameStackParamList,
    DeviceNameStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';
import TrezorConnect from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';

import { deviceNameFormValidationSchema } from '../deviceNameFormSchema';

export const MAX_LENGTH = 16;

type NavigationProps = StackNavigationProps<
    DeviceNameStackParamList,
    DeviceNameStackRoutes.DeviceName
>;

export const useChangeDeviceName = (deviceKey: DeviceKey | undefined) => {
    const { translate } = useTranslate();
    const navigation = useNavigation<NavigationProps>();
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const { analytics } = useServices(injectNativeAnalytics);
    const form = useForm({
        validation: deviceNameFormValidationSchema(translate),
        defaultValues: {
            deviceName: device?.label || '',
        },
        mode: 'onChange',
        reValidateMode: 'onChange',
    });

    const deviceNameError = form.formState.errors.deviceName;
    const deviceNameValue = useWatch({ control: form.control, name: 'deviceName' });
    const isMaxLengthReached = deviceNameValue.length >= MAX_LENGTH;
    const isSubmittable = form.formState.isValid && deviceNameValue.length <= MAX_LENGTH;

    const hintMessage =
        !deviceNameError &&
        isMaxLengthReached &&
        translate('moduleDeviceSettings.changeDeviceName.validations.maxLengthInfo');

    const onSubmit = form.handleSubmit(async ({ deviceName }) => {
        if (!device) return;

        const label = deviceName.length === 0 ? device.name : deviceName;
        if (deviceName === device.label) {
            navigation.goBack();

            return;
        }

        navigation.navigate(DeviceNameStackRoutes.ContinueOnTrezor);
        const response = await TrezorConnect.applySettings({
            device: {
                path: device.path,
            },
            label,
        });

        if (!response.success) {
            navigation.goBack();

            return;
        }

        navigation.navigate(DeviceNameStackRoutes.DeviceNameLoadingScreen);

        analytics.report({
            type: events.settingsDeviceChangeLabelEvent.name,
        });
    });

    return {
        form,
        deviceNameValue,
        deviceNameError,
        isSubmittable,
        hintMessage,
        device,
        onSubmit,
        isMaxLengthReached,
    };
};
