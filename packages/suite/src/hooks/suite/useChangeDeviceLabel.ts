import { type UseFormReturn, useForm, useWatch } from 'react-hook-form';

import { yupResolver } from '@hookform/resolvers/yup';

import { injectDesktopAnalytics } from '@suite/analytics';
import { yup } from '@suite/forms';
import { type TranslationFunction, useTranslation } from '@suite/intl';
import { events } from '@suite-common/analytics';
import { type DeviceRootState, selectDeviceLabelOrName } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { isAscii } from '@trezor/utils';

import { applySettingsThunk } from '#src/actions/settings/deviceSettingsActions';
import { MAX_LABEL_LENGTH } from '#src/constants/suite/device';

import { useSelector } from './useSelector';

const changeDeviceLabelSchema = (t: TranslationFunction) =>
    yup.object({
        deviceLabel: yup
            .string()
            .max(
                MAX_LABEL_LENGTH,
                t('TR_LABEL_ERROR_LENGTH', {
                    length: MAX_LABEL_LENGTH,
                }),
            )
            .test({
                test: isAscii,
                message: t('TR_LABEL_ERROR_CHARACTERS'),
            }),
    });

export const useChangeDeviceLabel = (
    deviceKey: DeviceKey | undefined,
): {
    form: UseFormReturn<yup.InferType<ReturnType<typeof changeDeviceLabelSchema>>, unknown>;
    handleSubmit: (onSuccess?: () => void) => void;
} => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const { translationString } = useTranslation();
    const deviceLabel = useSelector((state: DeviceRootState) =>
        selectDeviceLabelOrName(state, deviceKey),
    );

    const form = useForm({
        resolver: yupResolver(changeDeviceLabelSchema(translationString)),
        defaultValues: {
            deviceLabel,
        },
        mode: 'onSubmit',
        reValidateMode: 'onChange',
    });

    const { control } = form;
    const currentLabel = useWatch({ control, name: 'deviceLabel' });

    const onSubmit = form.handleSubmit(({ deviceLabel }) => {
        dispatch(applySettingsThunk({ label: deviceLabel, deviceKey }));
        analytics.report({
            type: events.settingsDeviceChangeLabelEvent.name,
        });
    });

    const handleSubmit = async (onSuccess?: () => void) => {
        if (currentLabel === deviceLabel) {
            onSuccess?.();

            return;
        }

        try {
            await onSubmit();
            onSuccess?.();
        } catch (error) {
            console.error(error);
        }
    };

    return { form, handleSubmit };
};
