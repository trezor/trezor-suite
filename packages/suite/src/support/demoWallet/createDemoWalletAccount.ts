import { getSupportedNetworks } from '@suite-common/wallet-config';
import { accountsActions } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { enhanceHistory, enhanceTransaction, isPending } from '@suite-common/wallet-utils';
import { type AccountInfo } from '@trezor/connect';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { DEMO_WALLET_STATIC_SESSION_ID } from './demoWalletDevice';

export type DemoWalletAccount = {
    account: Account;
    /** Newest first, as a backend lists them. */
    transactions: WalletAccountTransaction[];
};

const compareNewestFirst = (a: WalletAccountTransaction, b: WalletAccountTransaction) => {
    if (isPending(a) !== isPending(b)) {
        return isPending(a) ? -1 : 1;
    }

    return (b.blockTime ?? 0) - (a.blockTime ?? 0);
};

type CreateDemoWalletAccountParams = Pick<Account, 'symbol' | 'index' | 'path' | 'accountType'> & {
    /** What a backend returns for the account, its transactions included. */
    accountInfo: AccountInfo;
};

/**
 * Turns backend account data into the account and transactions the store holds, through the code
 * discovery uses: the `createAccount` action builds the account, `enhanceTransaction` its rows.
 */
export const createDemoWalletAccount = ({
    accountInfo,
    ...identity
}: CreateDemoWalletAccountParams): DemoWalletAccount => {
    const { account: discoveredAccount } = accountsActions.createAccount(
        {
            ...identity,
            accountInfo,
            deviceState: DEMO_WALLET_STATIC_SESSION_ID,
            visible: true,
        },
        getSupportedNetworks(),
    ).payload;
    // The accounts reducer drops the transactions from the history the same way.
    const account = { ...discoveredAccount, history: enhanceHistory(discoveredAccount.history) };
    const transactions = (accountInfo.history.transactions ?? [])
        .map(transaction => enhanceTransaction(transaction, account))
        .toSorted(compareNewestFirst);

    return { account, transactions };
};
