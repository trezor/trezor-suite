import { useEffect, useEffectEvent } from 'react';
import { useFormContext, useFormState, useWatch } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { InputError } from '@suite/form';
import { Translation, useTranslation } from '@suite/intl';
import { selectLanguage } from '@suite/settings';
import { type FormState } from '@suite-common/wallet-types';
import { NumberInput } from '@trezor/product-components';

import { FEE_LIMIT } from './constants';
import { getTronFeeLimitRules } from './getTronFeeLimitRules';
import { useFeesContext } from '../../context/FeesContext';

export const CustomFeeTron = () => {
    const { feeInfo } = useFeesContext();
    const locale = useSelector(selectLanguage);
    const { translationString } = useTranslation();

    const { control, getValues, setValue } = useFormContext<FormState>();
    const { errors } = useFormState<FormState>();

    const estimatedFeeLimit = useWatch({ control, name: 'estimatedFeeLimit' });
    const { maxFee, minFee } = feeInfo;

    const initializeFeeLimit = useEffectEvent(() => {
        if (getValues(FEE_LIMIT) === '' && estimatedFeeLimit) {
            setValue(FEE_LIMIT, estimatedFeeLimit);
        }
    });

    useEffect(() => {
        initializeFeeLimit();
    }, []);

    const feeLimitRules = getTronFeeLimitRules({
        translationString,
        minFee,
        maxFee,
        estimatedFeeLimit,
    });

    const useRecommendedButtonProps =
        errors.feeLimit?.type === 'feeLimit'
            ? {
                  onClick: () =>
                      estimatedFeeLimit &&
                      setValue(FEE_LIMIT, estimatedFeeLimit, { shouldValidate: true }),
                  text: translationString('CUSTOM_FEE_USE_RECOMMENDED'),
              }
            : undefined;

    return (
        <NumberInput
            label={<Translation id="TR_TRON_FEE_LIMIT" />}
            locale={locale}
            control={control}
            hasError={!!errors.feeLimit}
            name={FEE_LIMIT}
            data-testid={FEE_LIMIT}
            rules={feeLimitRules}
            bottomText={
                errors.feeLimit?.message ? (
                    <InputError
                        message={errors.feeLimit.message}
                        buttonProps={useRecommendedButtonProps}
                    />
                ) : null
            }
        />
    );
};
