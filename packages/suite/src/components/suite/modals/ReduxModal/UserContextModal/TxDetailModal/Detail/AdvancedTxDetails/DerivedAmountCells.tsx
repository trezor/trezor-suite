import { BaseCurrencyValue, FormattedCryptoAmount } from '@suite/amount';
import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type SignOperator } from '@suite-common/suite-types';
import { toTokenAddress } from '@suite-common/tokens';
import {
    type TransactionDisplayAmountLine,
    type TransactionDisplayAmountSign,
    selectBaseCurrency,
    selectHistoricFiatRatesByTimestamp,
} from '@suite-common/wallet-core';
import { asTimestamp } from '@suite-common/wallet-types';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { Table, Text } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';

import { HistoricRateChange } from './HistoricRateChange';

const SIGN_OPERATORS: Record<TransactionDisplayAmountSign, SignOperator | undefined> = {
    positive: 'positive',
    negative: 'negative',
    neutral: undefined,
};

type DerivedAmountCellsProps = {
    line: TransactionDisplayAmountLine;
    blockTime?: number;
};

/**
 * The cells of an amount that is not one of the transaction's transfers, which the transaction
 * classifier read from its calldata or staking data: an allowance, an unstaked amount, the wrapped
 * leg of a wrap.
 */
export const DerivedAmountCells = ({ line, blockTime }: DerivedAmountCellsProps) => {
    const { asset, amount, sign, isUnlimited } = line;
    const tokenAddress =
        asset.contractAddress === undefined ? undefined : toTokenAddress(asset.contractAddress);
    const historicTimestamp = blockTime === undefined ? undefined : asTimestamp(blockTime);

    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const fiatRateKey = getFiatRateKey(asset.networkSymbol, baseCurrencyCode, tokenAddress);
    const historicRate = useSelector(state =>
        selectHistoricFiatRatesByTimestamp(state, fiatRateKey, historicTimestamp),
    );

    if (isUnlimited || amount === undefined) {
        return (
            <>
                <Table.Cell align="end">
                    <Text intent="neutral" data-testid="@modal/tx-details/unlimited-allowance">
                        <Translation id="TR_APPROVE_AMOUNT_UNLIMITED" />{' '}
                        <AssetSymbol
                            networkSymbol={asset.networkSymbol}
                            contractAddress={tokenAddress}
                            isTruncated
                        />
                    </Text>
                </Table.Cell>
                <Table.Cell colSpan={3} />
            </>
        );
    }

    return (
        <>
            <Table.Cell align="end">
                <Text intent="neutral">
                    <FormattedCryptoAmount
                        value={amount}
                        networkSymbol={asset.networkSymbol}
                        contractAddress={asset.contractAddress}
                        signValue={SIGN_OPERATORS[sign]}
                        data-testid="@modal/tx-details/derived-amount"
                    />
                </Text>
            </Table.Cell>
            <Table.Cell align="end">
                <Text intent="neutral">
                    <BaseCurrencyValue
                        amount={amount}
                        symbol={asset.networkSymbol}
                        tokenAddress={tokenAddress}
                        historicRate={historicRate}
                        useHistoricRate
                    />
                </Text>
            </Table.Cell>
            <Table.Cell align="end">
                <Text intent="neutral">
                    <BaseCurrencyValue
                        amount={amount}
                        symbol={asset.networkSymbol}
                        tokenAddress={tokenAddress}
                    />
                </Text>
            </Table.Cell>
            <Table.Cell align="end">
                {historicTimestamp !== undefined && (
                    <HistoricRateChange
                        symbol={asset.networkSymbol}
                        historicRate={historicRate}
                        historicTimestamp={historicTimestamp}
                        tokenAddress={tokenAddress}
                    />
                )}
            </Table.Cell>
        </>
    );
};
