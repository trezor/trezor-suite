import type { AllowedQueryKey } from '../types';

type TransactionsPageQueryKeyParams = {
    accountKeys: readonly string[];
    contractAddress: string | undefined;
    page: number;
    perPage: number;
};

const lidoWithdrawalRequestsKey = (accountKey: string) => ['lido-withdrawal-requests', accountKey];

export const commonQueryKeys = {
    networkTxSimulation: (input?: any) => ['network-tx-simulation', input],
    dappScan: (url?: string) => ['dapp-scan', url],
    validatorsQueue: (accountKey: string | undefined, timestamp?: number) => [
        'everstake',
        'validatorsQueue',
        accountKey,
        timestamp ?? 'no-ts',
    ],
    resolveNamedAddress: (symbol: string, value: string) => [
        'resolve-named-address',
        symbol,
        value,
    ],
    solanaRewards: (...args: any[]) => ['solana-rewards', ...args],
    solanaRewardsTotal: (symbol: string, address: string) => [
        'solana-rewards-total',
        symbol,
        address,
    ],
    tronStakingStats: () => ['tron-staking-stats'],
    stakingStats: (networkSymbol: string) => ['staking-stats', networkSymbol],
    stakingValidatorsQueue: (params?: { timestamp?: number | null }) => [
        'staking-validators-queue',
        params?.timestamp ?? null,
    ],
    stakingCardanoPools: (params?: { limit?: number; offset?: number | null }) => [
        'staking-cardano-pools',
        params?.limit ?? null,
        params?.offset ?? null,
    ],
    stakingProductInfo: (productId: string) => ['staking-product-info', productId],
    stakingAccountData: (accountKey: string, productId: string) => [
        'staking-account-data',
        accountKey,
        productId,
    ],
    lidoWithdrawalRequests: lidoWithdrawalRequestsKey,
    lidoWithdrawalClaims: (accountKey: string, requests: readonly { id: string }[]) => [
        ...lidoWithdrawalRequestsKey(accountKey),
        'claims',
        requests,
    ],
    lidoWithdrawalAllowance: (accountKey: string) => ['lido-withdrawal-allowance', accountKey],
    lidoStakeLimit: (accountKey: string) => ['lido-stake-limit', accountKey],
    lidoWithdrawalQueueState: (accountKey: string) => ['lido-withdrawal-queue-state', accountKey],
    lidoWithdrawalDays: (stETHAmount: number) => ['lido-withdrawal-days', stETHAmount],
    yieldOpportunity: (vaultId: string | undefined) => ['yield-opportunities', 'single', vaultId],
    yieldOpportunitiesList: (params: { limit: number }) => ['yield-opportunities', 'list', params],
    yieldOpportunitiesByAddress: (params: { outputToken?: string; network?: string }) => [
        'yield-opportunities',
        'by-address',
        params,
    ],
    merklRewards: (...args: any[]) => ['merkl-rewards', ...args],
    missingRateTickers: (...args: any[]) => ['missing-rate-tickers', ...args],
    assetPriceHistory: (
        symbol: string | null | undefined,
        tokenAddress: string | undefined,
        ...args: unknown[]
    ) => ['asset-price-history', symbol, tokenAddress, ...args],
    transactionsPage: ({
        accountKeys,
        contractAddress,
        page,
        perPage,
    }: TransactionsPageQueryKeyParams) => [
        'transactions',
        'page',
        accountKeys,
        contractAddress ?? null,
        page,
        perPage,
    ],
    allTransactions: (accountKeys: readonly string[]) => ['transactions', 'all', accountKeys],
    // `lastKnownNonce` (account.misc.nonce) is part of the key, not just an input to the fetcher —
    // when it changes (e.g. a delayed accountsActions.updateAccount lands after a tx was already
    // added to the store), the query must be treated as brand new and refetched, rather than
    // keeping whichever value happened to be current at the first-ever mount forever.
    evmConfirmedNonce: (symbol: string, descriptor: string, lastKnownNonce: string) => [
        'evm-confirmed-nonce',
        symbol,
        descriptor,
        lastKnownNonce,
    ],
} as const satisfies Record<string, AllowedQueryKey>;

export const desktopQueryKeys = {
    // The fetched graph data is stored in redux (`wallet.graph`), the query itself only drives the
    // fetching — `newestConfirmedTxids` is what makes it refetch once a transaction the graph data
    // doesn't include yet gets mined. See `useTransactionGraphUpdater`.
    accountGraphUpdate: (accountKey: string | undefined, newestConfirmedTxids: string) => [
        'account-graph-update',
        accountKey,
        newestConfirmedTxids,
    ],
    composeEvmCancelTx: (accountKey: string, txid: string) => [
        'compose-evm-cancel-tx',
        accountKey,
        txid,
    ],
    dateFnsLocale: (language: string) => ['date-fns-locale', language],
    intlMessages: (locale: string) => ['intl-messages', locale],
    defaultUrls: (symbol: string) => ['default-urls', symbol],
    rankedTokenDefinitions: () => ['ranked-token-definitions'],
    proxyImage: (src?: string) => ['proxy-image', src],
    inactiveTokens: (symbol: string, accountKey?: string) =>
        accountKey ? ['inactive-tokens', symbol, accountKey] : ['inactive-tokens', symbol],
} as const satisfies Record<string, AllowedQueryKey>;

export const tradingQueryKeys = {
    otcData: () => ['trading', 'otc-data'],
    catalogs: () => ['trading', 'catalog'],
    // Keyed by server, so switching the trade API server never serves another server's catalog.
    catalog: (serverUrl: string, catalog: string): string[] => [
        ...tradingQueryKeys.catalogs(),
        serverUrl,
        catalog,
    ],
} as const satisfies Record<string, AllowedQueryKey>;
