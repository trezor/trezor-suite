import { type ReactNode } from 'react';

import { type BaseCurrencyAmount } from '@suite-common/wallet-types';
import { Card, Collapsible, Divider, Row, Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { StakingPositionAmount } from './StakingPositionAmount';

type StakingPositionDetailCollapsibleCardProps = {
    title: ReactNode;
    /** Without an amount the header shows the title alone and the card starts expanded. */
    cryptoAmount: string | null;
    fiatAmount: BaseCurrencyAmount | null;
    symbol: NetworkSymbol;
    children: ReactNode;
    'data-testid'?: string;
};

export const StakingPositionDetailCollapsibleCard = ({
    title,
    cryptoAmount,
    fiatAmount,
    symbol,
    children,
    'data-testid': dataTestId,
}: StakingPositionDetailCollapsibleCardProps) => (
    <Card paddingType="none" data-testid={dataTestId}>
        {/* A header without an amount says too little on its own, so its content shows at once. */}
        <Collapsible defaultIsOpen={cryptoAmount === null}>
            <Collapsible.Toggle as="button">
                <Row
                    justifyContent="space-between"
                    alignItems="center"
                    height={56}
                    padding={{ horizontal: 20, vertical: 12 }}
                    data-testid={dataTestId === undefined ? undefined : `${dataTestId}/toggle`}
                >
                    <Text typographyStyle="body-sm-strong">{title}</Text>

                    <Row alignItems="center" gap={16}>
                        {cryptoAmount !== null && (
                            <StakingPositionAmount
                                cryptoAmount={cryptoAmount}
                                fiatAmount={fiatAmount}
                                symbol={symbol}
                                data-testid={
                                    dataTestId === undefined ? undefined : `${dataTestId}/amount`
                                }
                            />
                        )}

                        <Collapsible.ToggleIcon size={20} />
                    </Row>
                </Row>
            </Collapsible.Toggle>

            <Collapsible.Content>
                <Divider margin={0} />

                {children}
            </Collapsible.Content>
        </Collapsible>
    </Card>
);
