import {
    type TokenDefinitionsRootState,
    isPhishingTransaction,
    selectNetworkTokenDefinitions,
} from '@suite-common/token-definitions';
import {
    type FiatRatesRootState,
    TRANSACTIONS_MODULE_PREFIX,
    type TransactionsRootState,
    type WalletSettingsRootState,
    createSimpleTargetId,
    selectAccountTransactionsMarkedAsNotScam,
    selectBaseCurrency,
    selectHistoricFiatRates,
    selectTransactions,
} from '@suite-common/wallet-core';
import { type Account, type ExportFileType } from '@suite-common/wallet-types';
import { getAccountTransactions } from '@suite-common/wallet-utils';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import {
    type SelectAccountLabelsForSearchState,
    selectAccountLabelsForSearch,
} from '#src/selectors/suite/selectAccountLabelsForSearch';
import {
    type ExportedTransaction,
    formatData,
    getExportedFileName,
} from '#src/utils/wallet/exportTransactionsUtils';
import {
    type TransactionFilter,
    searchAccountTransactions,
} from '#src/utils/wallet/transactionFilters';

const NO_FILTERS: readonly TransactionFilter[] = [];

export type ExportTransactionsAccount = {
    account: Account;
    /** What the account is called when the user gave it no label. */
    defaultName: string;
};

export type ExportTransactionsThunkParams = {
    accounts: readonly ExportTransactionsAccount[];
    /**
     * Names the file of an export across accounts, whose every row then names its account and
     * its network. Without it the export is the one of a single account, named after `accounts[0]`.
     */
    walletName?: string;
    type: ExportFileType;
    filters?: readonly TransactionFilter[];
    searchQuery: string;
};

export type ExportTransactionsThunkState = FiatRatesRootState &
    SelectAccountLabelsForSearchState &
    TokenDefinitionsRootState &
    TransactionsRootState &
    WalletSettingsRootState;

export type ExportTransactionsThunkDeps = WithServices<{
    saveAs: (data: Blob, fileName: string) => void;
}>;

export const exportTransactionsThunk = createThunk<
    void,
    ExportTransactionsThunkParams,
    { state: ExportTransactionsThunkState; extra: ExportTransactionsThunkDeps }
>(
    `${TRANSACTIONS_MODULE_PREFIX}/exportTransactions`,
    async (
        { accounts, walletName, type, filters = NO_FILTERS, searchQuery },
        { getState, extra },
    ) => {
        const { services } = extra;
        const [firstAccount] = accounts;

        if (firstAccount === undefined) return;

        const allTransactions = selectTransactions(getState());
        const historicFiatRates = selectHistoricFiatRates(getState());
        const baseCurrencyCode = selectBaseCurrency(getState());
        const now = Date.now();

        const getAccountName = ({ account, defaultName }: ExportTransactionsAccount) =>
            selectAccountLabelsForSearch(getState(), account).accountLabel || defaultName;

        const transactions = accounts
            .flatMap(exportedAccount => {
                const { account } = exportedAccount;
                const accountLabels = selectAccountLabelsForSearch(getState(), account);
                const accountName = getAccountName(exportedAccount);
                const tokenDefinitions =
                    selectNetworkTokenDefinitions(getState(), account.symbol) || {};
                const txsMarkedAsNotScam = selectAccountTransactionsMarkedAsNotScam(
                    getState(),
                    account.key,
                );
                const accountTransactions = getAccountTransactions(
                    account.key,
                    allTransactions,
                ).filter(transaction => transaction.blockHeight !== -1);

                return searchAccountTransactions({
                    account,
                    transactions: accountTransactions,
                    labels: accountLabels,
                    filters,
                    searchQuery,
                    now,
                }).map((transaction): ExportedTransaction => ({
                    transaction: {
                        ...transaction,
                        targets: transaction.targets.map(target => ({
                            ...target,
                            outputLabel: accountLabels.outputLabels
                                .get(transaction.txid)
                                ?.get(createSimpleTargetId(target)),
                        })),
                    },
                    accountName,
                    isPhishing: isPhishingTransaction({
                        transaction,
                        tokenDefinitions,
                        historicRates: historicFiatRates,
                        txsMarkedAsNotScam,
                    }).isPhishing,
                }));
            })
            // The stored transactions are not guaranteed to be sorted, and accounts never are.
            .sort((a, b) => (b.transaction.blockTime || 0) - (a.transaction.blockTime || 0));

        const name = walletName ?? getAccountName(firstAccount);
        const data = await formatData(
            {
                name,
                symbol: walletName === undefined ? firstAccount.account.symbol : undefined,
                type,
                transactions,
                baseCurrencyCode,
            },
            historicFiatRates,
        );

        services.saveAs(data, getExportedFileName(name, type));
    },
);
