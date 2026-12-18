import { type SignVerifyFieldProps } from '@suite-common/sign-verify';
import { InputWrapper, Select, type SelectItemType } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

type SignVerifyFormatProps<TFormat extends string> = Pick<
    SignVerifyFieldProps<TFormat>,
    'value' | 'onChange'
> & {
    options: SelectItemType<TFormat>[];
    isCompleted: boolean;
};

// The picker offers only the valid formats, so the form has no format error to show.
export const defaultFormatErrorRenderers = {
    OneOf: () => null,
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
