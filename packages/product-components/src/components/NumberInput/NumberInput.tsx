import { useCallback } from 'react';
import {
    type FieldPathByValue,
    type FieldValues,
    type PathValue,
    type UseControllerProps,
    useController,
} from 'react-hook-form';

import { NumberInputBase, type NumberInputBaseProps } from './NumberInputBase';

/** A field the input can be bound to: one that holds the text the input writes. */
export type NumberInputFieldPath<TFieldValues extends FieldValues> = FieldPathByValue<
    TFieldValues,
    string | undefined
>;

export type NumberInputProps<
    TFieldValues extends FieldValues,
    TName extends NumberInputFieldPath<TFieldValues> = NumberInputFieldPath<TFieldValues>,
> = Omit<
    NumberInputBaseProps<PathValue<TFieldValues, TName>>,
    'name' | 'value' | 'onChange' | 'innerRef'
> &
    Omit<UseControllerProps<TFieldValues, TName>, 'rules'> & {
        onChange?: (value: PathValue<TFieldValues, TName> & string) => void;
        // The form and the field are read from `control` and `name`, never from the rules.
        rules?: NoInfer<UseControllerProps<TFieldValues, TName>['rules']>;
    };

export const NumberInput = <
    TFieldValues extends FieldValues,
    TName extends NumberInputFieldPath<TFieldValues> = NumberInputFieldPath<TFieldValues>,
>({
    name,
    rules,
    control,
    onChange: onChangeCallback,
    defaultValue,
    ...props
}: NumberInputProps<TFieldValues, TName>) => {
    const {
        field: { value = '', onChange, ref, ...controlProps },
        fieldState: { invalid },
    } = useController<TFieldValues, TName>({
        name,
        control,
        rules,
        defaultValue,
    });

    const handleChange = useCallback(
        (cleanInput: PathValue<TFieldValues, TName> & string) => {
            onChange(cleanInput);

            // The input cannot read the values of the form, so the rules are run without them
            // here. This is the one place where the type does not hold.
            const formValues = {} as TFieldValues;
            // get the latest error state
            const hasError =
                (typeof rules?.validate === 'function' &&
                    !!rules.validate(cleanInput, formValues)) ||
                (typeof rules?.validate === 'object' &&
                    Object.values(rules.validate).some(validateFunction =>
                        validateFunction(cleanInput, formValues),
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
        <NumberInputBase<PathValue<TFieldValues, TName>>
            {...props}
            {...controlProps}
            value={value}
            onChange={handleChange}
            innerRef={ref}
        />
    );
};
