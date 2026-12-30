import { type ReactNode } from 'react';

import { Box, Dot } from '@trezor/components';

type AttentionDotProps = {
    isShown: boolean;
    children: ReactNode;
};

export const AttentionDot = ({ isShown, children }: AttentionDotProps) =>
    isShown ? (
        <Box position={{ type: 'relative' }} display="inline-flex" minWidth={0} maxWidth="100%">
            {children}
            <Box position={{ type: 'absolute', top: 0, right: 0 }} pointerEvents="none">
                <Dot intent="critical" size={6} data-testid="@account/attention-dot" />
            </Box>
        </Box>
    ) : (
        children
    );
