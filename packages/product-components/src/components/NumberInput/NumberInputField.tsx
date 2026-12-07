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

export type NumberInputFieldProps<
    TFieldValues extends FieldValues,
    TName extends NumberInputFieldPath<TFieldValues> = NumberInputFieldPath<TFieldValues>,
> = Omit<
    NumberInputBaseProps<PathValue<TFieldValues, TName>>,
    'name' | 'value' | 'onChange' | 'innerRef'
> &
    Omit<UseControllerProps<TFieldValues, TName>, 'rules'> & {
        onChange?: (value: PathValue<TFieldValues, TName> & string) => void;
    };

/**
 * A number input bound to a string field of a form. It takes no `rules`: the form validates the
 * field, e.g. with a schema resolver.
 */
export const NumberInputField = <
    TFieldValues extends FieldValues,
    TName extends NumberInputFieldPath<TFieldValues> = NumberInputFieldPath<TFieldValues>,
>({
    name,
    control,
    defaultValue,
    onChange: onChangeCallback,
    ...props
}: NumberInputFieldProps<TFieldValues, TName>) => {
    const {
        field: { value = '', onChange, ref, ...controlProps },
    } = useController<TFieldValues, TName>({
        name,
        control,
        defaultValue,
    });

    const handleChange = (cleanInput: PathValue<TFieldValues, TName> & string) => {
        onChange(cleanInput);
        onChangeCallback?.(cleanInput);
    };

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
