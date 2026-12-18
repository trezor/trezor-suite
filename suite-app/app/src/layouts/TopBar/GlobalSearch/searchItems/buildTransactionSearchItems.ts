import { type TranslationFunction } from '@suite/intl';
import { type SearchAccountLabels } from '@suite-common/transaction-search';
import { type TransactionsByAccount } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { ReceiptIcon } from '@trezor/icons';

import { type GlobalSearchItem } from '../globalSearchTypes';
import { getAccountSearchTitle } from './buildAccountSearchItems';

const TXID_EDGE_LENGTH = 8;

type BuildTransactionSearchItemsParams = {
    accounts: readonly Account[];
    /** Labels of the accounts, in the same order. */
    accountLabels: readonly SearchAccountLabels[];
    transactions: TransactionsByAccount;
    translationString: TranslationFunction;
};

const shortenTxid = (txid: string) =>
    txid.length <= TXID_EDGE_LENGTH * 2
        ? txid
        : `${txid.slice(0, TXID_EDGE_LENGTH)}…${txid.slice(-TXID_EDGE_LENGTH)}`;

/**
 * Transactions are found by the beginning of their ID or by the labels of their outputs. Only
 * the transactions Suite has already loaded are covered.
 */
export const buildTransactionSearchItems = ({
    accounts,
    accountLabels,
    transactions,
    translationString,
}: BuildTransactionSearchItemsParams): GlobalSearchItem[] =>
    accounts.flatMap((account, index) => {
        const labels = accountLabels[index];
        const accountTitle = getAccountSearchTitle(account, labels, translationString);
        const { descriptor, symbol, deviceState } = account;

        return (transactions[account.key] ?? []).map(({ txid }): GlobalSearchItem => {
            const outputLabels = [...(labels?.outputLabels.get(txid)?.values() ?? [])];

            return {
                id: `transaction:${account.key}:${txid}`,
                section: 'transactions',
                title: outputLabels.length > 0 ? outputLabels.join(', ') : shortenTxid(txid),
                hint: { type: 'text', text: accountTitle },
                identifiers: [txid],
                icon: { type: 'icon', icon: ReceiptIcon },
                target: {
                    type: 'transaction',
                    txid,
                    account: { descriptor, symbol, deviceState },
                },
            };
        });
    });
