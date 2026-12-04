import {
    type FieldPathByValue,
    type FieldValues,
    type PathValue,
    type UseControllerProps,
    useController,
} from 'react-hook-form';

import { NumberInputBase, type NumberInputBaseProps } from './NumberInputBase';

export type NumberInputFieldProps<
    TFieldValues extends FieldValues,
    TName extends FieldPathByValue<TFieldValues, string | undefined>,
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
    TName extends FieldPathByValue<TFieldValues, string | undefined>,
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
