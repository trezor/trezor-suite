import { type ReactNode } from 'react';

import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';
import { Column, type Padding, Table, Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { DiscreetTranslation } from '#src/components/suite/DiscreetTranslation';
import { useSelector } from '#src/hooks/suite/useSelector';

import { StakingPositionAmount } from '../position/StakingPositionAmount';

const CELL_PADDING = { vertical: 12, horizontal: 20 } satisfies Padding;

type LidoWithdrawalRequestRowProps = {
    id: string;
    amount: string;
    children?: ReactNode;
    symbol: NetworkSymbol;
};

export const LidoWithdrawalRequestRow = ({
    id,
    amount,
    children,
    symbol,
}: LidoWithdrawalRequestRowProps) => {
    const fiatAmount = useSelector(state => selectFiatFromCryptoValue(state, amount, symbol));

    return (
        <Table.Row>
            <Table.Cell padding={CELL_PADDING}>
                <Column gap={4}>
                    <Text typographyStyle="body-sm-strong">
                        <DiscreetTranslation id="TR_EARN_LIDO_WITHDRAWAL_NFT_ID" values={{ id }} />
                    </Text>
                    {children && (
                        <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                            {children}
                        </Text>
                    )}
                </Column>
            </Table.Cell>
            <Table.Cell align="end" padding={CELL_PADDING}>
                <StakingPositionAmount
                    cryptoAmount={amount}
                    fiatAmount={fiatAmount}
                    symbol={symbol}
                />
            </Table.Cell>
        </Table.Row>
    );
};
