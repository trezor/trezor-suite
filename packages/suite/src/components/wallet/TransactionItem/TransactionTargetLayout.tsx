import { type ReactNode } from 'react';

import styled from 'styled-components';

import { HiddenPlaceholder } from '@suite/discreet-mode';
import { BlurWrapper, Column, Row, Text } from '@trezor/components';

import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';

// The amount a failed transaction was meant to move.
const StruckThrough = styled.span`
    text-decoration: line-through;
`;

type TransactionTargetLayoutProps = {
    addressLabel: ReactNode;
    amount?: ReactNode;
    fiatAmount?: ReactNode;
    useHiddenPlaceholder?: boolean;
    isBlurred?: boolean;
    isStruckThrough?: boolean;
    /** Shown under the label in secondary text, e.g. the address a label stands for. */
    addressDetail?: ReactNode;
    /** A small tag next to the label, e.g. Change. */
    tag?: ReactNode;
    /** Lets the label wrap instead of ending in an ellipsis: a full address is never cut off. */
    isAddressLabelWrapped?: boolean;
};

export const TransactionTargetLayout = ({
    addressLabel,
    amount,
    fiatAmount,
    useHiddenPlaceholder,
    isBlurred,
    isStruckThrough = false,
    addressDetail,
    tag,
    isAddressLabelWrapped = false,
}: TransactionTargetLayoutProps) => {
    const { isBelowTablet } = useLayoutSize();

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
                {amount && (
                    <BlurWrapper $isBlurred={isBlurred ?? false}>
                        {isStruckThrough ? (
                            <StruckThrough data-testid="@transaction-item/struck-through-amount">
                                {amount}
                            </StruckThrough>
                        ) : (
                            amount
                        )}
                    </BlurWrapper>
                )}
            </Text>
            <Text {...commonProps} isTabular align="end">
                {fiatAmount}
            </Text>
        </>
    );

    const label = (
        <Text
            {...commonProps}
            ellipsisLineCount={isAddressLabelWrapped ? undefined : 1}
            overflowWrap={isAddressLabelWrapped ? 'anywhere' : undefined}
            padding={8}
            margin={-8}
        >
            {useHiddenPlaceholder === false ? (
                addressLabel
            ) : (
                <HiddenPlaceholder>{addressLabel}</HiddenPlaceholder>
            )}
        </Text>
    );

    return (
        <>
            {/* The grid expects one cell for the label, so its detail and tag share that cell. */}
            {addressDetail !== undefined || tag !== undefined ? (
                <Row gap={8} alignItems="flex-start">
                    <Column gap={2} alignItems="flex-start">
                        {label}
                        {addressDetail !== undefined && (
                            <Text
                                typographyStyle="body-sm"
                                intent="neutral"
                                priority="secondary"
                                overflowWrap="anywhere"
                                as="div"
                            >
                                <HiddenPlaceholder>{addressDetail}</HiddenPlaceholder>
                            </Text>
                        )}
                    </Column>
                    {tag}
                </Row>
            ) : (
                label
            )}

            {isBelowTablet ? <Column>{amounts}</Column> : amounts}
        </>
    );
};
