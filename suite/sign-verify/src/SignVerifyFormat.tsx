import { type ReactNode } from 'react';
import {
    type Control,
    type FieldPathByValue,
    type FieldValues,
    type UseFormReturn,
    useController,
    useFormState,
} from 'react-hook-form';

import { Translation } from '@suite/intl';
import { Box, Row, SelectBar, Text, Tooltip } from '@trezor/components';

const FORMAT_SWITCH_WIDTH = 360;

type SignVerifyFormatOption<TFormat extends string> = {
    value: TFormat;
    label: ReactNode;
};

type SignVerifyFormatProps<TValues extends FieldValues, TFormat extends string> = {
    form: UseFormReturn<TValues, unknown, FieldValues>;
    name: FieldPathByValue<TValues, TFormat>;
    options: SignVerifyFormatOption<TFormat>[];
    tooltip?: ReactNode;
};

export const SignVerifyFormat = <TValues extends FieldValues, TFormat extends string>({
    form,
    name,
    options,
    tooltip,
}: SignVerifyFormatProps<TValues, TFormat>) => {
    // The name is checked against the form's values above, so the field can be read untyped.
    const control = form.control as Control<FieldValues>;
    const { field } = useController({ control, name });
    const { isSubmitSuccessful } = useFormState({ control });

    const label = (
        <Text case="capitalize" intent="neutral" priority="secondary" typographyStyle="body-md">
            <Translation id="TR_FORMAT" />
        </Text>
    );

    return (
        <Row gap={12}>
            {tooltip ? (
                <Tooltip maxWidth={330} content={tooltip} hasIcon>
                    {label}
                </Tooltip>
            ) : (
                label
            )}
            <Box width={FORMAT_SWITCH_WIDTH}>
                <SelectBar
                    isFullWidth
                    isDisabled={isSubmitSuccessful}
                    options={options}
                    selectedOption={field.value}
                    onChange={field.onChange}
                    data-testid="@sign-verify/format"
                />
            </Box>
        </Row>
    );
};
