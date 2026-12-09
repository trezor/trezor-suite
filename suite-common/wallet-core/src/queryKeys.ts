import type { GetNamedAddressSupportDep } from '@suite-common/networks';
import { createQueryKeys, skipToken } from '@suite-common/react-query';
import type { AccountWithNetworkType, TickerId, Timestamp } from '@suite-common/wallet-types';
import { tryGetAccountIdentity } from '@suite-common/wallet-utils';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { asCoinSymbol } from '@trezor/connect-common';
import type { NetworkSymbol } from '@trezor/network-module-types';
import type { DispatchDep } from '@trezor/redux-utils';

import { updateFiatRatesThunk } from './fiat-rates/fiatRatesThunks';
import { getResolveMode } from './named-address/namedAddressQuery';

const NAMED_ADDRESS_STALE_TIME_MS = 10 * 60 * 1000;
const NAMED_ADDRESS_GC_TIME_MS = 60 * 60 * 1000;
// A definitively absent name resolves to `null` rather than throwing, so retries only ever
// cover transport failures. Keep it to one so a flaky backend cannot multiply into a burst.
const NAMED_ADDRESS_RETRY_COUNT = 1;
const NAMED_ADDRESS_RETRY_DELAY_MS = 200;

type ResolveNamedAddressDeps = GetNamedAddressSupportDep & {
    /** Backend identity the lookup rides on; see `tryGetAccountIdentity`. */
    identity?: string;
};

export const walletCoreQueryKeys = createQueryKeys('walletCore', {
    /**
     * The one resolution query, so the hook that renders the hint and the form validator that
     * blocks submission land on the same cache entry and one network round trip.
     *
     * The value is trimmed here rather than by the caller: an untrimmed key would silently split
     * "vitalik.eth" and " vitalik.eth " into two entries.
     */
    resolveNamedAddress: (
        symbol: NetworkSymbol | null | undefined,
        value: string,
        deps: ResolveNamedAddressDeps,
    ) => {
        const trimmedValue = value.trim();

        // eslint-disable-next-line @tanstack/query/exhaustive-deps -- the backend identity picks the connection, not the answer, so accounts share one entry
        return {
            queryKey: [symbol ?? undefined, trimmedValue],
            queryFn: () => {
                const support = deps.getNamedAddressSupport(symbol);
                const mode = getResolveMode(support, trimmedValue);

                // `enabled` keeps the hook off this path; a direct caller reaching it asked to
                // resolve something no resolver on this network can answer.
                if (!support.isSupported || !symbol || mode === 'idle') {
                    throw new Error(`Unsupported resolve mode: ${mode}`);
                }

                return mode === 'forward'
                    ? support.resolver.resolveNamedAddress(symbol, trimmedValue, {
                          identity: deps.identity,
                      })
                    : support.resolver.reverseResolveAddress(symbol, trimmedValue, {
                          identity: deps.identity,
                      });
            },
            staleTime: NAMED_ADDRESS_STALE_TIME_MS,
            gcTime: NAMED_ADDRESS_GC_TIME_MS,
            retry: NAMED_ADDRESS_RETRY_COUNT,
            retryDelay: NAMED_ADDRESS_RETRY_DELAY_MS,
            refetchOnWindowFocus: false,
        };
    },
    missingRateTickers: (
        tickers: TickerId[],
        baseCurrencyCode: BaseCurrencyCode,
        deps: DispatchDep,
    ) => ({
        queryKey: [tickers, baseCurrencyCode],
        queryFn: () =>
            deps
                .dispatch(
                    updateFiatRatesThunk({
                        tickers,
                        baseCurrencyCode,
                        rateType: 'current',
                        fetchAttemptTimestamp: Date.now() as Timestamp,
                        forceFetchToken: true,
                    }),
                )
                .unwrap(),
    }),
    // `lastKnownNonce` (account.misc.nonce) is part of the key, not just an input to the fetcher —
    // when it changes (e.g. a delayed accountsActions.updateAccount lands after a tx was already
    // added to the store), the query must be treated as brand new and refetched, rather than
    // keeping whichever value happened to be current at the first-ever mount forever.
    // eslint-disable-next-line @tanstack/query/exhaustive-deps -- tryGetAccountIdentity only reads stable identity fields that don't widen the key
    evmConfirmedNonce: (account: AccountWithNetworkType<'ethereum'> | undefined) => ({
        queryKey: [account?.symbol, account?.descriptor, account?.misc.nonce],
        queryFn: account
            ? async () => {
                  const response = await TrezorBlockchain.getAccountInfo({
                      coin: asCoinSymbol(account.symbol),
                      descriptor: account.descriptor,
                      identity: tryGetAccountIdentity(account),
                      details: 'basic',
                      confirmedNonce: true,
                  });

                  if (!response.success) throw new Error(response.error.message);

                  const confirmedNonce = response.payload.misc?.confirmedNonce;
                  if (confirmedNonce != null) {
                      return { nonce: confirmedNonce, isTrusted: true as const };
                  }

                  // Falls back to the account's last-synced (potentially pending-inclusive) nonce
                  // when the backend doesn't return a mined-only count yet (trezor/blockbook#1562).
                  // This value is untrusted, so it still needs getEvmNonceInfo's reconciliation.
                  return { nonce: account.misc.nonce, isTrusted: false as const };
              }
            : skipToken,
    }),
});
