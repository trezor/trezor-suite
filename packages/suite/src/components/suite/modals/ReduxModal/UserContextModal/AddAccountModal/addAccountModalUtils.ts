import { type Network } from '@suite-common/wallet-config';
import {
    type EvmAccountType,
    getEvmAccountGroupKey,
    isGroupableEvmAccount,
} from '@suite-common/wallet-core';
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

// The caller scopes this list to visible, successfully discovered EVM accounts of one type.
export const getNextEvmAccountIndex = (accounts: Account[], pinnedNetwork?: NetworkSymbol) => {
    const next = accounts.reduce((index, account) => Math.max(index, account.index + 1), 0);
    if (next === 0 || accounts.some(account => account.index === next - 1 && !account.empty)) {
        return next;
    }

    // A halted discovery may have created the address on a sibling network only.
    if (
        pinnedNetwork &&
        !accounts.some(account => account.index === next - 1 && account.symbol === pinnedNetwork)
    ) {
        return next - 1;
    }

    return undefined;
};

type GetEvmAccountOptionsParams = {
    accounts: Account[];
    deviceState?: string;
    accountType: EvmAccountType;
    pinnedNetwork?: NetworkSymbol;
};

export const getEvmAccountOptions = ({
    accounts,
    deviceState,
    accountType,
    pinnedNetwork,
}: GetEvmAccountOptionsParams) => {
    const evmAccounts = accounts.filter(
        account => account.deviceState === deviceState && isGroupableEvmAccount(account),
    );

    return {
        accountCount: new Set(evmAccounts.map(getEvmAccountGroupKey)).size,
        nextIndex: getNextEvmAccountIndex(
            evmAccounts.filter(account => account.accountType === accountType),
            pinnedNetwork,
        ),
    };
};
