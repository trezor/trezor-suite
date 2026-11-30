import { type ReactNode } from 'react';
import { useController } from 'react-hook-form';

import { Translation } from '@suite/intl';
import { Box, Row, SelectBar, Text, Tooltip } from '@trezor/components';

import { type SignVerifyValues } from './SignVerifyValues';

const FORMAT_SWITCH_WIDTH = 360;

type SignVerifyFormatOption = {
    value: string;
    label: ReactNode;
};

type SignVerifyFormatProps = {
    options: SignVerifyFormatOption[];
    tooltip?: ReactNode;
};

export const SignVerifyFormat = ({ options, tooltip }: SignVerifyFormatProps) => {
    const { field, formState } = useController<SignVerifyValues, 'format'>({ name: 'format' });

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
                    isDisabled={formState.isSubmitSuccessful}
                    options={options}
                    selectedOption={field.value}
                    onChange={field.onChange}
                    data-testid="@sign-verify/format"
                />
            </Box>
        </Row>
    );
};
