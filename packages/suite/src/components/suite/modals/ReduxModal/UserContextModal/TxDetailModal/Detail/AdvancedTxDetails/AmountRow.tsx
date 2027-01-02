import { type ReactNode } from 'react';

import { BaseCurrencyValue, FormattedCryptoAmount } from '@suite/amount';
import { type SignValue } from '@suite-common/suite-types';
import { type TokenAddress } from '@suite-common/tokens';
import { type Timestamp } from '@suite-common/wallet-types';
import { Table, Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { HistoricRateChange } from './HistoricRateChange';

type AmountRowProps = {
    symbol: NetworkSymbol;
    blockTime?: number;
    label?: ReactNode;
    amount: string;
    signValue?: SignValue;
    historicRate?: number;
    tokenAddress?: TokenAddress;
    /** Replaces the plain crypto amount, for example with a token or an NFT. */
    children?: ReactNode;
    'data-testid'?: string;
};

export const AmountRow = ({
    symbol,
    blockTime,
    label,
    amount,
    signValue,
    historicRate,
    tokenAddress,
    children,
    'data-testid': dataTestId,
}: AmountRowProps) => (
    <Table.Row>
        <Table.Cell>
            {!!label && (
                <Text intent="neutral" priority="secondary">
                    {label}
                </Text>
            )}
        </Table.Cell>
        <Table.Cell align="end">
            <Text intent="neutral">
                {children ?? (
                    <FormattedCryptoAmount
                        value={amount}
                        networkSymbol={symbol}
                        signValue={signValue}
                        data-testid={dataTestId}
                    />
                )}
            </Text>
        </Table.Cell>
        <Table.Cell align="end">
            <Text intent="neutral">
                <BaseCurrencyValue
                    amount={amount}
                    symbol={symbol}
                    tokenAddress={tokenAddress}
                    historicRate={historicRate}
                    useHistoricRate
                />
            </Text>
        </Table.Cell>
        <Table.Cell align="end">
            <Text intent="neutral">
                <BaseCurrencyValue amount={amount} symbol={symbol} tokenAddress={tokenAddress} />
            </Text>
        </Table.Cell>
        <Table.Cell align="end">
            {!!blockTime && (
                <HistoricRateChange
                    symbol={symbol}
                    historicRate={historicRate}
                    historicTimestamp={blockTime as Timestamp}
                    tokenAddress={tokenAddress}
                />
            )}
        </Table.Cell>
    </Table.Row>
);
