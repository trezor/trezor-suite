import { type ReactElement, useCallback } from 'react';
import {
    type FieldPath,
    type FieldValues,
    type PathValue,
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

// The input writes any string, so it fits only a field that can hold one: not a field of string
// constants, and not a boolean or a number.
type StringFieldPath<TFieldValues extends FieldValues> = {
    [TPath in FieldPath<TFieldValues>]: string extends PathValue<TFieldValues, TPath>
        ? TPath
        : never;
}[FieldPath<TFieldValues>];

export type NumberInputProps<
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> = NumberInputOwnProps &
    Omit<UseControllerProps<TFieldValues, TName>, 'name' | 'rules'> & {
        name: TName & StringFieldPath<TFieldValues>;
        // The form and the field are read from `control` and `name`, never from the rules.
        rules?: NoInfer<UseControllerProps<TFieldValues, TName>['rules']>;
    };

export function NumberInput<
    TFieldValues extends FieldValues,
    TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>(props: NumberInputProps<TFieldValues, TName>): ReactElement;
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
