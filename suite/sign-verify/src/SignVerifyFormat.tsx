import { type ReactNode } from 'react';

import { useStore } from '@tanstack/react-form';

import { Translation } from '@suite/intl';
import { Box, Row, SelectBar, Text, Tooltip } from '@trezor/components';

import { useFieldContext, useFormContext } from './signVerifyFormContexts';
import { selectIsCompleted } from './signVerifyFormState';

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
    const field = useFieldContext<string>();
    const form = useFormContext();
    const isCompleted = useStore(form.store, selectIsCompleted);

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
                    selectedOption={field.state.value}
                    onChange={field.handleChange}
                    data-testid="@sign-verify/format"
                />
            </Box>
        </Row>
    );
};
