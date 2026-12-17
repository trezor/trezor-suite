import { type ReactNode } from 'react';

import { Box, Row, Text } from '@trezor/components';

type TransactionSearchPanelRowProps = {
    leading?: ReactNode;
    children: ReactNode;
    trailing?: ReactNode;
    /** Highlighted by the keyboard or the mouse, as the item Enter picks. */
    isActive: boolean;
    onClick: () => void;
    onMouseEnter: () => void;
    'data-testid'?: string;
};

export const TransactionSearchPanelRow = ({
    leading,
    children,
    trailing,
    isActive,
    onClick,
    onMouseEnter,
    'data-testid': dataTestId,
}: TransactionSearchPanelRowProps) => (
    <Box
        cursor="pointer"
        borderRadius={4}
        backgroundColor={isActive ? 'elementFillGhostHovered' : undefined}
        onClick={onClick}
        onMouseEnter={onMouseEnter}
        data-testid={dataTestId}
    >
        <Row gap={12} padding={{ vertical: 8, horizontal: 12 }}>
            {leading}
            <Text intent="neutral" typographyStyle="body-sm" ellipsisLineCount={1}>
                {children}
            </Text>
            {trailing !== undefined && <Box margin={{ left: 'auto' }}>{trailing}</Box>}
        </Row>
    </Box>
);
