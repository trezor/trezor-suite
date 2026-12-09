import type { AccountKey } from '@suite-common/wallet-types';
import type { WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import type { AccountsRootState } from '../accounts/accountsReducer';

export type AccountTransactionsFetchStatusDetail =
    | {
          status: 'loading' | 'idle';
          error: null;
      }
    | {
          status: 'error';
          error: string;
      };

export type AccountTransactionsHistoryStatus = {
    areAllTransactionsLoaded: boolean;
    fetchedPages: { count: number; perPage: number };
};

export type TransactionsByAccount = {
    [key: AccountKey]: WalletAccountTransaction[];
};

export interface TransactionsState {
    transactions: TransactionsByAccount;
    phishing: { [key: AccountKey]: string[] };
    fetchStatusDetail: {
        [key: AccountKey]: AccountTransactionsFetchStatusDetail &
            Partial<AccountTransactionsHistoryStatus>;
    };
}

export type TransactionsRootState = {
    wallet: {
        transactions: TransactionsState & {
            // We need to override types because there could be nulls/undefined in transactions array because of pagination
            // This should be fixed in TransactionsState but it will throw lot of errors then in desktop Suite
            transactions: { [key: AccountKey]: (WalletAccountTransaction | null | undefined)[] };
        };
    };
} & AccountsRootState;
