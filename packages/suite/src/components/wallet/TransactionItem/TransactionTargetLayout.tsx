import { type ReactNode } from 'react';

import styled from 'styled-components';

import { HiddenPlaceholder } from '@suite/discreet-mode';
import { BlurWrapper, Column, Text } from '@trezor/components';

import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';

// Keep EditableText's row height when the mask replaces the label.
const LabelPlaceholder = styled(HiddenPlaceholder)`
    display: flex;
    align-items: center;
    min-height: 28px;
    width: fit-content;
    max-width: 100%;
`;

type TransactionTargetLayoutProps = {
    addressLabel: ReactNode;
    amount?: ReactNode;
    fiatAmount?: ReactNode;
    labelMode?: 'read-only' | 'editable' | 'editing';
    isBlurred?: boolean;
};

export const TransactionTargetLayout = ({
    addressLabel,
    amount,
    fiatAmount,
    labelMode = 'read-only',
    isBlurred,
}: TransactionTargetLayoutProps) => {
    const { isBelowTablet } = useLayoutSize();
    const Placeholder = labelMode === 'read-only' ? HiddenPlaceholder : LabelPlaceholder;

    const commonProps = {
        typographyStyle: 'body-md',
        intent: 'neutral',
        priority: 'secondary',
        as: 'div',
    } as const;

    const cryptoAmountProps = {
        ...commonProps,
        priority: 'primary',
    } as const;

    const amounts = (
        <>
            <Text {...cryptoAmountProps} align="end">
                {amount && <BlurWrapper $isBlurred={isBlurred ?? false}>{amount}</BlurWrapper>}
            </Text>
            <Text {...commonProps} isTabular align="end">
                {fiatAmount}
            </Text>
        </>
    );

    return (
        <>
            <Text {...commonProps} ellipsisLineCount={1} padding={8} margin={-8}>
                <Placeholder hideContent isRevealed={labelMode === 'editing'}>
                    {addressLabel}
                </Placeholder>
            </Text>

            {isBelowTablet ? <Column>{amounts}</Column> : amounts}
        </>
    );
};
