import { type ReactNode } from 'react';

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

import { useSelector } from '#src/hooks/suite/useSelector';

import { TransactionTargetLayout } from './TransactionTargetLayout';

const SIGN_OPERATORS: Record<TransactionDisplayAmountSign, SignOperator | undefined> = {
    positive: 'positive',
    negative: 'negative',
    neutral: undefined,
};

type TransactionAmountLineRowProps = {
    line: TransactionDisplayAmountLine;
    label: ReactNode;
    blockTime?: number;
    useFiatValues: boolean;
    isBlurred: boolean;
};

/**
 * A row for an amount the classifier derived from the transaction's calldata or staking data,
 * which therefore has no target row of its own: an allowance, an unstaked amount, the wrapped leg
 * of a wrap.
 */
export const TransactionAmountLineRow = ({
    line,
    label,
    blockTime,
    useFiatValues,
    isBlurred,
}: TransactionAmountLineRowProps) => {
    const { asset, amount, sign, isUnlimited, isStruckThrough } = line;
    const tokenAddress =
        asset.contractAddress === undefined ? undefined : toTokenAddress(asset.contractAddress);

    const fiatCurrencyCode = useSelector(selectBaseCurrency);
    const fiatRateKey = getFiatRateKey(asset.networkSymbol, fiatCurrencyCode, tokenAddress);
    const historicRate = useSelector(state =>
        selectHistoricFiatRatesByTimestamp(
            state,
            fiatRateKey,
            blockTime === undefined ? undefined : asTimestamp(blockTime),
        ),
    );

    return (
        <TransactionTargetLayout
            addressLabel={label}
            isBlurred={isBlurred}
            isStruckThrough={isStruckThrough}
            amount={
                isUnlimited ? (
                    <span data-testid="@transaction-item/unlimited-allowance">
                        <Translation id="TR_APPROVE_AMOUNT_UNLIMITED" />{' '}
                        <AssetSymbol
                            networkSymbol={asset.networkSymbol}
                            contractAddress={tokenAddress}
                            isTruncated
                        />
                    </span>
                ) : (
                    <FormattedCryptoAmount
                        value={amount}
                        networkSymbol={asset.networkSymbol}
                        contractAddress={asset.contractAddress}
                        signValue={SIGN_OPERATORS[sign]}
                    />
                )
            }
            fiatAmount={
                useFiatValues && !!historicRate && amount !== undefined && !isStruckThrough ? (
                    <BaseCurrencyValue
                        amount={amount}
                        symbol={asset.networkSymbol}
                        tokenAddress={tokenAddress}
                        historicRate={historicRate}
                        useHistoricRate
                    />
                ) : undefined
            }
        />
    );
};
