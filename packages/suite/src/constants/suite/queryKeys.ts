import { isRejected } from '@reduxjs/toolkit';

import { createQueryKeys, skipToken } from '@suite-common/react-query';
import type { TokenAddress } from '@suite-common/tokens';
import {
    type TransactionRetrieverDep,
    composeEthereumCancelTransactionThunk,
} from '@suite-common/wallet-core';
import type {
    Account,
    AccountKey,
    WalletAccountTransactionWithRequiredRbfParams,
} from '@suite-common/wallet-types';
import { getStellarInactiveTokens } from '@suite-common/wallet-utils';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import type { NetworkSymbol } from '@trezor/network-module-types';
import type { DispatchDep } from '@trezor/redux-utils';
import { IMAGE_PROXY_API_AUTH_BEARER, IMAGE_PROXY_API_URL } from '@trezor/urls';

type AccountGraphUpdateDeps = {
    requestGraphUpdate: (abortSignal: AbortSignal) => Promise<unknown>;
};

export const suiteQueryKeys = createQueryKeys('suite', {
    defaultUrls: (symbol: NetworkSymbol) => ({
        queryKey: [symbol],
        queryFn: async () => {
            const result = await TrezorBlockchain.getDefaultBackend({ coin: symbol });

            if (!result.success) {
                throw new Error('Failed to get the default backend');
            }

            return result.payload?.url ?? [];
        },
    }),
    // Keyed by the account, not by its tokens, so activating a token refetches explicitly.
    // eslint-disable-next-line @tanstack/query/exhaustive-deps -- the fetch reads the account's tokens, which are not part of its identity
    inactiveTokens: (account: Account | undefined) => ({
        queryKey: [account?.symbol, account?.key],
        queryFn: account ? () => getStellarInactiveTokens(account) : skipToken,
    }),
    // The fetched graph data is stored in redux (`wallet.graph`), the query itself only drives the
    // fetching — `newestConfirmedTxids` is what makes it refetch once a transaction the graph data
    // doesn't include yet gets mined. See `useTransactionGraphUpdater`.
    accountGraphUpdate: (
        accountKey: AccountKey | undefined,
        newestConfirmedTxids: string,
        deps?: AccountGraphUpdateDeps,
    ) => ({
        queryKey: [accountKey, newestConfirmedTxids],
        queryFn: deps
            ? async ({ signal }) => {
                  await deps.requestGraphUpdate(signal);

                  // The graph data lives in redux, but `undefined` is not an allowed query result.
                  return null;
              }
            : skipToken,
    }),
    composeEvmCancelTx: (
        account: Account,
        tx: WalletAccountTransactionWithRequiredRbfParams,
        deps: DispatchDep,
        // eslint-disable-next-line @tanstack/query/exhaustive-deps -- account.key and txid identify the cancel tx; the rest of the account and tx only feed the compose
    ) => ({
        queryKey: [account.key, tx.txid],
        queryFn:
            account.networkType === 'ethereum'
                ? async () => {
                      const result = await deps.dispatch(
                          composeEthereumCancelTransactionThunk({ account, tx }),
                      );
                      if (isRejected(result)) {
                          throw new Error(
                              result.payload?.message ?? result.payload?.error ?? 'Unknown error',
                          );
                      }

                      return result.payload;
                  }
                : skipToken,
        // A composed cancel tx is signed right away — never reuse one cached from a previous
        // modal open.
        gcTime: 0,
    }),
    proxyImage: (src: string | undefined) => ({
        queryKey: [src],
        queryFn: src
            ? async ({ signal }) => {
                  // Load a remote image through the proxy to preserve the privacy of our users.
                  const res = await fetch(`${IMAGE_PROXY_API_URL}?url=${encodeURIComponent(src)}`, {
                      headers: { Authorization: `Bearer ${IMAGE_PROXY_API_AUTH_BEARER}` },
                      signal,
                  });

                  if (!res.ok) {
                      throw new Error('Image fetch failed');
                  }

                  return URL.createObjectURL(await res.blob());
              }
            : skipToken,
        staleTime: 24 * 60 * 60 * 1000,
    }),
    transactionsPage: (
        accountKeys: readonly AccountKey[],
        contractAddress: TokenAddress | undefined,
        page: number,
        perPage: number,
        deps: TransactionRetrieverDep,
    ) => ({
        queryKey: [accountKeys, contractAddress, page, perPage],
        queryFn: async ({ signal }) => {
            await deps.transactionRetriever.retrievePage({
                accountKeys,
                contractAddress,
                page,
                perPage,
                signal,
            });

            // useQuery takes no undefined data; the transactions themselves are in the store.
            return null;
        },
    }),
    allTransactions: (accountKeys: readonly AccountKey[], deps: TransactionRetrieverDep) => ({
        queryKey: [accountKeys],
        queryFn: async ({ signal }) => {
            await deps.transactionRetriever.retrieveAll({ accountKeys, signal });

            return null;
        },
    }),
});
