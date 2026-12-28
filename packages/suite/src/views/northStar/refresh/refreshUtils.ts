import { type AccountKey } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

export const MIN_REFRESH_DURATION_MS = 900;

export type RefreshableAccount = {
    accountKey: AccountKey;
    networkSymbol: NetworkSymbol;
};

export type RefreshOutcome =
    | { status: 'already-running' }
    | { status: 'offline' }
    | { status: 'done'; failedNetworkSymbols: NetworkSymbol[] };

type RefreshAccountsParams = {
    accounts: readonly RefreshableAccount[];
    /** Resolves to whether the account came back with fresh data. */
    refreshAccount: (account: RefreshableAccount) => Promise<boolean>;
};

/**
 * Refreshes every account at once and names the networks that could not be reached. A network
 * that fails, or throws, never stops the others.
 */
export const refreshAccounts = async ({
    accounts,
    refreshAccount,
}: RefreshAccountsParams): Promise<NetworkSymbol[]> => {
    const settled = await Promise.allSettled(accounts.map(account => refreshAccount(account)));
    const failedNetworkSymbols = new Set<NetworkSymbol>();

    settled.forEach((result, index) => {
        const account = accounts[index];
        const isRefreshed = result.status === 'fulfilled' && result.value;

        if (account !== undefined && !isRefreshed) {
            failedNetworkSymbols.add(account.networkSymbol);
        }
    });

    return [...failedNetworkSymbols];
};

type RunRefreshParams = RefreshAccountsParams & {
    getIsRefreshing: () => boolean;
    setIsRefreshing: (isRefreshing: boolean) => void;
    isOnline: boolean;
    /** Asks for new prices. It is not waited for: prices arrive on their own. */
    refreshRates: () => void;
    now: () => number;
    wait: (milliseconds: number) => Promise<void>;
};

/**
 * One refresh at a time: a call made while another runs does nothing, so ten quick clicks start
 * one. It lasts at least one full turn of the icon, so a fast refresh is still visible.
 */
export const runRefresh = async ({
    accounts,
    refreshAccount,
    getIsRefreshing,
    setIsRefreshing,
    isOnline,
    refreshRates,
    now,
    wait,
}: RunRefreshParams): Promise<RefreshOutcome> => {
    if (getIsRefreshing()) {
        return { status: 'already-running' };
    }

    setIsRefreshing(true);

    const startedAt = now();
    const finish = async () => {
        await wait(Math.max(0, MIN_REFRESH_DURATION_MS - (now() - startedAt)));
        setIsRefreshing(false);
    };

    if (!isOnline) {
        await finish();

        return { status: 'offline' };
    }

    refreshRates();

    const failedNetworkSymbols = await refreshAccounts({ accounts, refreshAccount });

    await finish();

    return { status: 'done', failedNetworkSymbols };
};
