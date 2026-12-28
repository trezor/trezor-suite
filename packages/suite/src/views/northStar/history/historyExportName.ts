import { type AccountKey } from '@suite-common/wallet-types';

import { type TransactionFilter } from '#src/utils/wallet/transactionFilters';

import { type MultichainAccount } from '../multichainAccounts/multichainAccountTypes';

type GetHistoryExportNameParams = {
    walletName: string;
    filters: readonly TransactionFilter[];
    multichainAccounts: readonly Pick<MultichainAccount, 'name' | 'allAccountKeys'>[];
};

const getFilteredAccountKey = (filters: readonly TransactionFilter[]): AccountKey | undefined => {
    const accountFilters = filters.flatMap(filter =>
        filter.kind === 'account' ? [filter.accountKey] : [],
    );

    return accountFilters.length === 1 ? accountFilters[0] : undefined;
};

/**
 * An export follows the filters, so one filtered to a single account holds that account's
 * transactions only. Its file says so: "My Trezor Savings" instead of "My Trezor".
 */
export const getHistoryExportName = ({
    walletName,
    filters,
    multichainAccounts,
}: GetHistoryExportNameParams) => {
    const accountKey = getFilteredAccountKey(filters);
    const account =
        accountKey === undefined
            ? undefined
            : multichainAccounts.find(({ allAccountKeys }) => allAccountKeys.includes(accountKey));

    return account === undefined ? walletName : `${walletName} ${account.name}`;
};
