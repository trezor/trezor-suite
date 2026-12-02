import { InputWrapper, Select, type SelectItemType } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

import { type SignVerifyFieldProps } from './types';

type SignVerifyFormatProps<TFormat extends string> = Pick<
    SignVerifyFieldProps<TFormat>,
    'value' | 'onChange'
> & {
    options: SelectItemType<TFormat>[];
    isCompleted: boolean;
};

export const SignVerifyFormat = <TFormat extends string>({
    value,
    onChange,
    options,
    isCompleted,
}: SignVerifyFormatProps<TFormat>) => {
    const title = <Translation id="signAndVerify.format.label" />;

    return (
        <InputWrapper label={title}>
            <Select
                title={title}
                items={options}
                value={value}
                onSelectItem={onChange}
                isReadOnly={isCompleted}
            />
        </InputWrapper>
    );
};
