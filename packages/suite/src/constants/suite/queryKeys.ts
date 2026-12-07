import { createQueryKeys } from '@suite-common/react-query';
import type { TokenAddress } from '@suite-common/tokens';
import type { AccountKey } from '@suite-common/wallet-types';
import type { NetworkSymbol } from '@trezor/network-module-types';

export const suiteQueryKeys = createQueryKeys('suite', {
    defaultUrls: (symbol: NetworkSymbol) => [symbol],
    inactiveTokens: (symbol: NetworkSymbol | undefined, accountKey: AccountKey | undefined) => [
        symbol,
        accountKey,
    ],
    // The fetched graph data is stored in redux (`wallet.graph`), the query itself only drives the
    // fetching — `newestConfirmedTxids` is what makes it refetch once a transaction the graph data
    // doesn't include yet gets mined. See `useTransactionGraphUpdater`.
    accountGraphUpdate: (accountKey: AccountKey | undefined, newestConfirmedTxids: string) => [
        accountKey,
        newestConfirmedTxids,
    ],
    composeEvmCancelTx: (accountKey: AccountKey, txid: string) => [accountKey, txid],
    proxyImage: (src: string | undefined) => [src],
    transactionsPage: (
        accountKeys: readonly AccountKey[],
        contractAddress: TokenAddress | undefined,
        page: number,
        perPage: number,
    ) => [accountKeys, contractAddress, page, perPage],
    allTransactions: (accountKeys: readonly AccountKey[]) => [accountKeys],
});
