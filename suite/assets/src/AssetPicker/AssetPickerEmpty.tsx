import { type ReactNode } from 'react';

import { Box, Column, Paragraph } from '@trezor/components';

type AssetPickerEmptyProps = {
    heading: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
};

export function AssetPickerEmpty({ heading, description, action }: AssetPickerEmptyProps) {
    return (
        <>
            <Column alignItems="center" gap={4}>
                <Paragraph typographyStyle="body-md">{heading}</Paragraph>
                {!!description && (
                    <Paragraph
                        textWrap="balance"
                        align="center"
                        maxWidth={320}
                        intent="neutral"
                        priority="secondary"
                        typographyStyle="body-sm"
                    >
                        {description}
                    </Paragraph>
                )}
            </Column>
            {!!action && <Box margin={{ top: 16 }}>{action}</Box>}
        </>
    );
}
