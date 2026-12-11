import { useMemo } from 'react';

import { getNetwork } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { isEarnYieldClaimSupported } from '@trezor/network-ethereum-suite-common';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { unique } from '@trezor/utils';

class ChainAddressKey {
    static readonly delimiter = ':';

    static compose(chainId: number, address: string) {
        return `${chainId}${ChainAddressKey.delimiter}${address}` as const;
    }

    static parse(key: `${number}:${string}`) {
        const [chainId, address] = key.split(ChainAddressKey.delimiter);

        if (!chainId || !address) {
            return null;
        }

        return {
            chainId: Number(chainId),
            address,
        } as const;
    }
}

export type MerklRewardsSource = {
    symbol: NetworkSymbol;
    address: string;
};

function getMerklRewardsQueryEntries(sources: MerklRewardsSource[]) {
    const candidatesForMerklRewards = sources.flatMap(source => {
        const network = getNetwork(source.symbol);

        if (!network?.chainId) {
            return [];
        }

        return [ChainAddressKey.compose(network.chainId, source.address)];
    });

    return unique(candidatesForMerklRewards)
        .map(candidate => {
            const parsed = ChainAddressKey.parse(candidate);

            if (!parsed) return null;

            const { chainId, address } = parsed;

            return { chainId: Number(chainId), address };
        })
        .filter((queryEntry): queryEntry is NonNullable<typeof queryEntry> => Boolean(queryEntry));
}

export function getMerklRewardsQueryEntriesForAccounts(accounts: Account[]) {
    const accountsRewardSources = accounts
        .filter(
            account =>
                account.networkType === 'ethereum' &&
                isEarnYieldClaimSupported(account.symbol) &&
                !account.empty,
        )
        .map(account => ({
            symbol: account.symbol,
            address: account.descriptor,
        }));

    return getMerklRewardsQueryEntries(accountsRewardSources);
}

export function useGetMerklRewardsQueryEntries(accounts: Account[]) {
    return useMemo(() => getMerklRewardsQueryEntriesForAccounts(accounts), [accounts]);
}
