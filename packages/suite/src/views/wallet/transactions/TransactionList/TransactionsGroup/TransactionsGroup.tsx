import { type ReactNode } from 'react';

import { isTokenDefinitionKnown, selectCoinDefinitions } from '@suite-common/token-definitions';
import { type TokenAddress } from '@suite-common/tokens';
import { selectHistoricFiatRates } from '@suite-common/wallet-core';
import { type Account, type Timestamp } from '@suite-common/wallet-types';
import {
    getErc4626Contracts,
    getFiatRateKey,
    isNftTokenTransfer,
    roundTimestampToNearestPastHour,
    sumTransactions,
    sumTransactionsFiat,
} from '@suite-common/wallet-utils';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { Column } from '@trezor/components';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';

import { useSelector } from '#src/hooks/suite/useSelector';

import { DayHeader } from './DayHeader';

type TransactionsGroupProps = {
    dateKey: string;
    transactions: WalletAccountTransaction[];
    children?: ReactNode;
    symbol: NetworkSymbol;
    accounts: readonly Account[];
    baseCurrencyCode: BaseCurrencyCode;
    index: number;
    isPending: boolean;
};

export const TransactionsGroup = ({
    dateKey,
    symbol,
    accounts,
    transactions,
    baseCurrencyCode,
    isPending,
    children,
    index,
}: TransactionsGroupProps) => {
    const historicFiatRates = useSelector(selectHistoricFiatRates);
    const tokenDefinitions = useSelector(state => selectCoinDefinitions(state, symbol));
    const totalAmountPerDay = sumTransactions(transactions);
    const totalFiatAmountPerDay = sumTransactionsFiat(
        transactions,
        baseCurrencyCode,
        historicFiatRates,
    );
    const erc4626Contracts = getErc4626Contracts(accounts.flatMap(account => account.tokens ?? []));
    const isMissingFiatRates = transactions.some(tx => {
        const fiatRateKey = getFiatRateKey(tx.symbol, baseCurrencyCode);
        const roundedTimestamp = roundTimestampToNearestPastHour(tx.blockTime as Timestamp);
        const historicCryptoRate = historicFiatRates?.[fiatRateKey]?.[roundedTimestamp];

        const isMissingTokenRate = tx.tokens
            .filter(
                token =>
                    !isNftTokenTransfer(token) &&
                    !erc4626Contracts.has(token.contract.toLowerCase()),
            )
            .some(token => {
                const isTokenKnown = isTokenDefinitionKnown(
                    tokenDefinitions?.data,
                    symbol,
                    token.contract,
                );

                if (!isTokenKnown) return false;

                const tokenFiatRateKey = getFiatRateKey(
                    tx.symbol,
                    baseCurrencyCode,
                    token.contract as TokenAddress,
                );
                const historicTokenRate = historicFiatRates?.[tokenFiatRateKey]?.[roundedTimestamp];

                return historicTokenRate === undefined || historicTokenRate === 0;
            });

        return historicCryptoRate === undefined || historicCryptoRate === 0 || isMissingTokenRate;
    });

    return (
        <Column
            gap={10}
            key={dateKey}
            data-testid={`@wallet/accounts/transaction-list/${isPending ? 'pending' : 'confirmed'}/group/${index}`}
        >
            <DayHeader
                dateKey={dateKey}
                symbol={symbol}
                totalAmount={totalAmountPerDay}
                totalFiatAmountPerDay={totalFiatAmountPerDay}
                localCurrency={baseCurrencyCode}
                isMissingFiatRates={isMissingFiatRates}
            />
            <Column gap={16}>{children}</Column>
        </Column>
    );
};
