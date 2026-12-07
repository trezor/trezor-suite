import { createQueryKeys } from '@suite-common/react-query';
import type { AccountDescriptor, TickerId } from '@suite-common/wallet-types';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import type { NetworkSymbol } from '@trezor/network-module-types';

export const walletCoreQueryKeys = createQueryKeys('walletCore', {
    resolveNamedAddress: (symbol: NetworkSymbol | undefined, value: string) => [symbol, value],
    missingRateTickers: (tickers: TickerId[], baseCurrencyCode: BaseCurrencyCode) => [
        tickers,
        baseCurrencyCode,
    ],
    // `lastKnownNonce` (account.misc.nonce) is part of the key, not just an input to the fetcher —
    // when it changes (e.g. a delayed accountsActions.updateAccount lands after a tx was already
    // added to the store), the query must be treated as brand new and refetched, rather than
    // keeping whichever value happened to be current at the first-ever mount forever.
    evmConfirmedNonce: (
        symbol: NetworkSymbol | undefined,
        descriptor: AccountDescriptor | undefined,
        lastKnownNonce: string | undefined,
    ) => [symbol, descriptor, lastKnownNonce],
});
