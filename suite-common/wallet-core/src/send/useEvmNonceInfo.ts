import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { useQuery } from '@suite-common/react-query';
import {
    type AccountWithNetworkType,
    type WalletAccountTransaction,
} from '@suite-common/wallet-types';
import { getEvmNonceInfo, getEvmNonceInfoFromConfirmedNonce } from '@suite-common/wallet-utils';

import { type AccountsRootState } from '../accounts/accountsReducer';
import { walletCoreQueryKeys } from '../queryKeys';
import type { TransactionsRootState } from '../transactions/transactionsReducerTypes';
import { selectAccountTransactions } from '../transactions/transactionsSelectors';

const EMPTY_TRANSACTIONS: WalletAccountTransaction[] = [];

type UseEvmNonceInfoOptions = {
    // Skips the backend fetch until the caller actually needs it (e.g. the send-form nonce
    // override panel isn't open yet, or the account isn't an ethereum account at all).
    enabled?: boolean;
};

/**
 * Fetches an EVM account's confirmed (mined-only) nonce once (e.g. when the account details page,
 * a transaction row, or the send-form nonce override panel loads) and combines it with the local
 * pending-tx list to derive the next available nonce (see `getEvmNonceInfo`). This is a
 * point-in-time display value, not a live guarantee — the authoritative check that actually gates
 * signing happens again, independently, right before broadcasting (`resolveEthereumNonce`'s
 * `fetchConfirmedNonce` inside `signEthereumSendFormTransactionThunk`).
 *
 * `account` may be `undefined` (e.g. a non-ethereum account, or not yet resolved) — the query is
 * then disabled and this returns `{ nonceInfo: undefined, isLoading: false }`, so callers that
 * render for every network type (like `TransactionItem`) can call this unconditionally.
 */
export const useEvmNonceInfo = (
    account: AccountWithNetworkType<'ethereum'> | undefined,
    { enabled = true }: UseEvmNonceInfoOptions = {},
) => {
    const transactions = useSelector((state: TransactionsRootState & AccountsRootState) =>
        account ? selectAccountTransactions(state, account.key) : EMPTY_TRANSACTIONS,
    );
    const isEnabled = enabled && account !== undefined;

    const { data, isLoading } = useQuery({
        ...walletCoreQueryKeys.evmConfirmedNonce(account),
        enabled: isEnabled,
    });

    return useMemo(() => {
        if (!isEnabled || data === undefined) return { nonceInfo: undefined, isLoading: false };

        const nonceInfo = data.isTrusted
            ? getEvmNonceInfoFromConfirmedNonce(parseInt(data.nonce, 10), transactions)
            : getEvmNonceInfo(parseInt(data.nonce, 10), transactions);

        return { nonceInfo, isLoading };
    }, [isEnabled, data, transactions, isLoading]);
};
