import { type RequireOneOrNone } from 'type-fest';

import {
    Input,
    type InputLabelVariantProps,
    type InputProps,
    InputWrapper,
    type InputWrapperProps,
} from '@suite-native/atoms';
import { type TxKeyPath } from '@suite-native/intl';

import { CopyButton } from '../components/CopyButton';
import { useField } from '../hooks/useField';
import { type FieldName } from '../types';

type AllowedTextInputFieldProps = Omit<
    Partial<InputProps>,
    keyof ReturnType<typeof useField> | 'defaultValue' | 'label' | 'placeholder' | 'labelType'
>;
type AllowedInputWrapperProps = Pick<InputWrapperProps, 'hint'>;

export type FieldProps = RequireOneOrNone<
    AllowedTextInputFieldProps &
        AllowedInputWrapperProps &
        InputLabelVariantProps & {
            name: FieldName;
            onBlur?: () => void;
            defaultValue?: string;
            valueTransformer?: (value: string) => string;
            showCopyButton?: boolean;
        },
    'rightIcon' | 'showCopyButton'
>;

type TextInputFieldProps<TError extends string> = FieldProps & {
    // Maps the error code a schema reports (`InferErrors` from `@trezor/zod`) to its translation.
    getErrorKey?: (error: TError) => TxKeyPath;
};

export const TextInputField = <TError extends string = string>({
    name,
    hint,
    label,
    readOnly,
    placeholder,
    onBlur,
    valueTransformer,
    onChangeText,
    defaultValue = '',
    labelType = 'innerLabel',
    rightIcon,
    showCopyButton = false,
    ref,
    getErrorKey,
    ...otherProps
}: TextInputFieldProps<TError>) => {
    const field = useField({
        name,
        defaultValue,
        valueTransformer,
    });
    const { errorMessage, onBlur: hookFormOnBlur, onChange, value, hasError } = field;

    const handleOnBlur = () => {
        hookFormOnBlur();
        onBlur?.();
    };

    const handleOnChange = (text: string) => {
        onChange(text);
        onChangeText?.(text);
    };

    // TODO: react-hook-form types a field error message as `string` whatever its resolver reports, so the
    // code the schema reported is cast back here; remove the cast once react-hook-form infers the field
    // errors from the resolver.
    const error =
        getErrorKey && errorMessage !== undefined
            ? getErrorKey(errorMessage as TError)
            : errorMessage;

    const innerLabelOrPlaceholderProps =
        labelType === 'innerLabel' ? { labelType, label } : { labelType, placeholder };
    const wrapperLabel = labelType === 'outsideLabel' ? label : undefined;

    return (
        <InputWrapper error={error} hint={hint} label={wrapperLabel}>
            <Input
                {...otherProps}
                {...innerLabelOrPlaceholderProps}
                ref={ref}
                // Forces a native layout reset of multiline read-only inputs after form is cleared.
                key={readOnly && !value ? 'read-only-empty' : null}
                onBlur={handleOnBlur}
                onChangeText={handleOnChange}
                value={value}
                readOnly={readOnly}
                hasError={hasError}
                rightIcon={showCopyButton ? <CopyButton value={value} /> : rightIcon}
            />
        </InputWrapper>
    );
};
