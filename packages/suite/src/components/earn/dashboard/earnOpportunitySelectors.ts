import {
    type StakingAccessRootState,
    type StakingPromoRootState,
    selectIsStakingOperationDisabled,
    selectStakingPromoProductDescriptors,
} from '@suite-common/earn-staking';
import { type StakingProductDescriptor } from '@suite-common/earn-staking-common';
import {
    type EarnListRootState,
    type YieldPromoListItem,
    selectDeviceSupportedNetworks,
    selectVisibleDeviceAccounts,
    selectYieldPromoListItems,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import {
    createWeakMapSelector,
    returnStableArrayIfEmpty,
    weakMapMemoize,
} from '@trezor/redux-utils';

export type EarnOpportunitiesRootState = StakingAccessRootState &
    StakingPromoRootState &
    EarnListRootState;

const createStableDescriptors = weakMapMemoize(
    (...descriptors: StakingProductDescriptor[]) => descriptors,
);

const createStableVaults = weakMapMemoize((...vaults: YieldPromoListItem[]) => vaults);

const hasAccount = (accounts: readonly Account[], networkSymbol: NetworkSymbol): boolean =>
    accounts.some(account => account.symbol === networkSymbol);

// The dashboard offers a mainnet product of a network the device holds an account on or could get
// one on, whatever the testnets setting. A network without an account is worth enabling only
// while its stake is not switched off.
export const selectEarnStakingOpportunities = (
    state: EarnOpportunitiesRootState,
): readonly StakingProductDescriptor[] => {
    const supportedNetworks = selectDeviceSupportedNetworks(state);
    const accounts = selectVisibleDeviceAccounts(state);

    return returnStableArrayIfEmpty(
        createStableDescriptors(
            ...selectStakingPromoProductDescriptors(state, false).filter(
                ({ id, networkSymbol }) =>
                    hasAccount(accounts, networkSymbol) ||
                    (supportedNetworks.includes(networkSymbol) &&
                        !selectIsStakingOperationDisabled(state, id, 'stake')),
            ),
        ),
    );
};

// The vaults of the networks the device holds an account on or could get one on, best rate first.
export const selectEarnYieldOpportunities =
    createWeakMapSelector.withTypes<EarnOpportunitiesRootState>()(
        [selectYieldPromoListItems, selectDeviceSupportedNetworks, selectVisibleDeviceAccounts],
        (vaults, supportedNetworks, accounts): readonly YieldPromoListItem[] =>
            returnStableArrayIfEmpty(
                createStableVaults(
                    ...vaults.filter(
                        ({ networkSymbol }) =>
                            hasAccount(accounts, networkSymbol) ||
                            supportedNetworks.includes(networkSymbol),
                    ),
                ),
            ),
    );
