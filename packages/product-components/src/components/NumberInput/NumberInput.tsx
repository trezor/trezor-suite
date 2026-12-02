import { type ReactElement, useCallback } from 'react';
import {
    type FieldPath,
    type FieldValues,
    type UseControllerProps,
    useController,
} from 'react-hook-form';

import { NumberInputBase, type NumberInputBaseProps } from './NumberInputBase';

type NumberInputOwnProps = Omit<
    NumberInputBaseProps,
    'name' | 'value' | 'onChange' | 'innerRef'
> & {
    onChange?: (value: string) => void;
};

export type NumberInputProps<TFieldValues extends FieldValues> = NumberInputOwnProps &
    Omit<UseControllerProps<TFieldValues>, 'rules'> & {
        rules?: UseControllerProps['rules'];
    };

export type NumberInputFieldProps<
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
> = NumberInputOwnProps & UseControllerProps<TFieldValues, TName>;

// Naming the field as a type argument checks `name` and `rules` against that one field. Without
// it the rules fit any form, so the validators of a string field can be shared between forms.
export function NumberInput<TFieldValues extends FieldValues>(
    props: NumberInputProps<TFieldValues>,
): ReactElement;
export function NumberInput<
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues>,
>(props: NumberInputFieldProps<TFieldValues, TName>): ReactElement;
export function NumberInput({
    name,
    rules,
    control,
    onChange: onChangeCallback,
    defaultValue,
    ...props
}: NumberInputProps<FieldValues>) {
    const {
        field: { value = '', onChange, ref, ...controlProps },
        fieldState: { invalid },
    } = useController({
        name,
        control,
        rules,
        defaultValue,
    });

    const handleChange = useCallback(
        (cleanInput: string) => {
            onChange(cleanInput);

            // get the latest error state
            const hasError =
                (typeof rules?.validate === 'function' && !!rules?.validate?.(cleanInput, {})) ||
                (typeof rules?.validate === 'object' &&
                    Object.values(rules.validate).some(validateFunction =>
                        validateFunction(cleanInput, {}),
                    ));
            // because the form is not updated yet after calling `onChange()`,
            // the value of `invalid` here is the one before this change has been handled
            const hasErrorStateChanged = hasError !== invalid;
            if (hasErrorStateChanged) {
                // delaying it because the form needs some time to update the error state
                // TODO: get rid of `onChangeCallback()` entirely and use the `watch` method from react-hook form
                setTimeout(() => {
                    onChangeCallback?.(cleanInput);
                }, 0);
            } else {
                onChangeCallback?.(cleanInput);
            }
        },
        [onChange, onChangeCallback, invalid, rules],
    );

    return (
        <NumberInputBase
            {...props}
            {...controlProps}
            value={value}
            onChange={handleChange}
            innerRef={ref}
        />
    );
}
