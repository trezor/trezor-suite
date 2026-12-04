import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { type SignVerifyFieldProps } from '@suite-common/sign-verify';
import { Box, Row, SelectBar, Text, Tooltip } from '@trezor/components';

const FORMAT_SWITCH_WIDTH = 360;

type SignVerifyFormatOption<TFormat extends string> = {
    value: TFormat;
    label: ReactNode;
};

type SignVerifyFormatProps<TFormat extends string> = Pick<
    SignVerifyFieldProps<TFormat>,
    'value' | 'onChange'
> & {
    options: SignVerifyFormatOption<TFormat>[];
    tooltip?: ReactNode;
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
    tooltip,
    isCompleted,
}: SignVerifyFormatProps<TFormat>) => {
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
                    isDisabled={isCompleted}
                    options={options}
                    selectedOption={value}
                    onChange={onChange}
                    data-testid="@sign-verify/format"
                />
            </Box>
        </Row>
    );
};
