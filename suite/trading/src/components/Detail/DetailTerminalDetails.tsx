import { type ReactNode } from 'react';

import { Box, Column, Divider, Text } from '@trezor/components';

type DetailTerminalDetailsProps = {
    children: ReactNode;
};

export const DetailTerminalDetails = ({ children }: DetailTerminalDetailsProps) => (
    <>
        <Divider margin={{ vertical: 0 }} />
        <Box padding={20}>
            <Text typographyStyle="body-sm" as="div">
                <Column gap={12}>{children}</Column>
            </Text>
        </Box>
    </>
);
