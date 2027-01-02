import {
    formatStakingAmount,
    getPotentialStakingRewards,
    selectStakingAccountLockup,
} from '@suite-common/earn-staking';
import { type StakingProductDescriptor } from '@suite-common/earn-staking-common';
import {
    type YieldPromoListItem,
    getYieldVaultDepositableBalance,
    selectVisibleDeviceAccountsByNetworkSymbol,
} from '@suite-common/wallet-core';
import { BigNumber } from '@trezor/utils';

import { type EarnRootState } from './earnSelectors';
import { estimateEarnRewards } from '../utils/earnRewardsUtils';

type StakingPotentialRewardsProduct = Pick<StakingProductDescriptor, 'networkSymbol' | 'limits'>;

type YieldPotentialRewardsVault = Pick<
    YieldPromoListItem,
    'networkSymbol' | 'underlyingTokenContract' | 'apy'
>;

/**
 * What a year at the rate would add on the balance the device's accounts could still stake in the
 * product, in the network's main unit. A liquid stake is the balance itself, so an account that
 * holds one has nothing left to stake.
 */
export const selectStakingPotentialRewards = (
    state: EarnRootState,
    { networkSymbol, limits }: StakingPotentialRewardsProduct,
    rate: number | null,
): string =>
    formatStakingAmount({
        amount: getPotentialStakingRewards({
            accounts: selectVisibleDeviceAccountsByNetworkSymbol(state, networkSymbol).filter(
                ({ key }) => selectStakingAccountLockup(state, key) !== 'liquid',
            ),
            limits,
            rate,
        }),
        networkSymbol,
    });

/**
 * What a year at the vault's rate would add on the balance the device's accounts could deposit,
 * in the main unit of the deposited asset.
 */
export const selectYieldPotentialRewards = (
    state: EarnRootState,
    { networkSymbol, underlyingTokenContract, apy }: YieldPotentialRewardsVault,
): string =>
    estimateEarnRewards({
        amount: selectVisibleDeviceAccountsByNetworkSymbol(state, networkSymbol)
            .reduce(
                (sum, account) =>
                    sum.plus(getYieldVaultDepositableBalance(account, underlyingTokenContract)),
                new BigNumber(0),
            )
            .toFixed(),
        rate: apy,
    });
