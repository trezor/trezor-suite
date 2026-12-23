import { TITLE_MAX_FONT_MULTIPLIER } from '@suite-native/atoms';
import { TextInputField, useFormContext } from '@suite-native/forms';
import { decimalTransformer, integerTransformer } from '@suite-native/helpers';
import { useTranslate } from '@suite-native/intl';
import { useDebounce } from '@trezor/react-utils';

import { type FeesFormValues } from '../../feesFormSchema';
import { FEE_LIMIT_FIELD_NAME } from '../../presets';

type CustomFeeInputProps = {
    name: Exclude<keyof FeesFormValues, 'feeLevel'>;
    label: string;
    unit?: string;
    keyboardType?: 'number-pad' | 'decimal-pad';
};

export const CustomFeeInput = ({
    name,
    label,
    unit,
    keyboardType = name === FEE_LIMIT_FIELD_NAME ? 'number-pad' : 'decimal-pad',
}: CustomFeeInputProps) => {
    const { translate } = useTranslate();
    const { setValue, trigger } = useFormContext<FeesFormValues>();
    const debounce = useDebounce();
    const labelWithUnit = unit
        ? translate('transactionManagement.fees.custom.bottomSheet.labelWithUnit', { label, unit })
        : label;

    const handleChange = (value: string) => {
        const transform = name === FEE_LIMIT_FIELD_NAME ? integerTransformer : decimalTransformer;
        setValue(name, transform(value));
        debounce(() => trigger(name));
    };

    return (
        <TextInputField
            labelType="outsideLabel"
            label={labelWithUnit}
            name={name}
            testID={`@transactionManagement/${name}-input`}
            keyboardType={keyboardType}
            maxFontSizeMultiplier={TITLE_MAX_FONT_MULTIPLIER}
            onChangeText={handleChange}
        />
    );
};
