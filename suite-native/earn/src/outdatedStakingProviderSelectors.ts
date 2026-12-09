import {
    type StakingDeviceRootState,
    type StakingPositionEntry,
    selectDeviceStakingPositionEntries,
} from '@suite-common/earn-staking';
import { hasStakingPositionWarning } from '@suite-common/earn-staking-common';
import { type NetworkSymbol } from '@trezor/network-module-types';

export type OutdatedStakingProviderExtent = 'all' | 'some' | 'none';

const isEntryOfAsset = (
    { descriptor: { networkSymbol: entrySymbol, asset } }: StakingPositionEntry,
    networkSymbol: NetworkSymbol,
    contractAddress?: string,
) =>
    entrySymbol === networkSymbol &&
    (asset.kind === 'native' ? contractAddress === undefined : asset.contract === contractAddress);

export const selectOutdatedStakingProviderExtent = (
    state: StakingDeviceRootState,
    networkSymbol: NetworkSymbol,
    contractAddress?: string,
): OutdatedStakingProviderExtent => {
    let hasOutdated = false;
    let hasHealthy = false;

    for (const entry of selectDeviceStakingPositionEntries(state)) {
        if (!isEntryOfAsset(entry, networkSymbol, contractAddress)) {
            continue;
        }

        if (hasStakingPositionWarning(entry.position, 'outdated-provider')) {
            hasOutdated = true;
        } else {
            hasHealthy = true;
        }

        if (hasOutdated && hasHealthy) {
            return 'some';
        }
    }

    return hasOutdated ? 'all' : 'none';
};

export const selectHasOutdatedStakingProvider = (
    state: StakingDeviceRootState,
    networkSymbol: NetworkSymbol,
    contractAddress?: string,
): boolean => selectOutdatedStakingProviderExtent(state, networkSymbol, contractAddress) !== 'none';
