import { type Network, type NetworkAccount } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { arrayPartition } from '@trezor/utils';

type GetSortedNetworksParams = {
    availableNetworks: Network[];
    enabledNetworkSymbols: NetworkSymbol[];
};

export const getSortedNetworks = ({
    availableNetworks,
    enabledNetworkSymbols,
}: GetSortedNetworksParams) => {
    const [enabledNetworks, disabledNetworks] = arrayPartition(availableNetworks, network =>
        enabledNetworkSymbols.includes(network.symbol),
    );

    return [...enabledNetworks, ...disabledNetworks];
};

export const getVisibleAccountCounts = (accounts: Account[], deviceState?: string) =>
    accounts.reduce<Partial<Record<NetworkSymbol, number>>>((counts, account) => {
        if (account.deviceState !== deviceState || !account.visible) {
            return counts;
        }

        counts[account.symbol] = (counts[account.symbol] ?? 0) + 1;

        return counts;
    }, {});

export const enqueueNetworkActivation = (
    queuedNetworkSymbols: NetworkSymbol[],
    networkSymbol: NetworkSymbol,
) =>
    queuedNetworkSymbols.includes(networkSymbol)
        ? queuedNetworkSymbols
        : [...queuedNetworkSymbols, networkSymbol];

export const DEFAULT_ACCOUNT_TYPE = 'normal';

/** The account type a network offers first, which is the one an account number stands for. */
export const getDefaultAccountType = (accountTypes: NetworkAccount[] | undefined) =>
    accountTypes?.find(({ accountType }) => accountType === DEFAULT_ACCOUNT_TYPE) ??
    accountTypes?.[0];
