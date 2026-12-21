import { type StakingAmount, stakingAmountSchema } from '@suite-common/earn-staking-common';
import { EVERSTAKE_ETHEREUM_POOL_ADDRESSES } from '@trezor/network-ethereum-suite-common';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

export type EverstakePoolDeployment = {
    poolAddress: string;
    /** The treasury the pool pays unstakes from, and an instant stake into. */
    withdrawTreasuryAddress: string;
    /** The contract a filled withdraw request is claimed from. */
    accountingAddress: string;
    minStakeAmount: StakingAmount;
};

// Each pool contract enforces its own minimum stake, so the minimum belongs to the deployment.
const EVERSTAKE_POOL_DEPLOYMENTS: Partial<Record<NetworkSymbol, EverstakePoolDeployment>> = {
    [asNetworkSymbol('eth')]: {
        poolAddress: EVERSTAKE_ETHEREUM_POOL_ADDRESSES.eth.pool,
        withdrawTreasuryAddress: EVERSTAKE_ETHEREUM_POOL_ADDRESSES.eth.withdrawTreasury,
        accountingAddress: EVERSTAKE_ETHEREUM_POOL_ADDRESSES.eth.accounting,
        minStakeAmount: stakingAmountSchema.parse('10000000000000000'),
    },
    [asNetworkSymbol('thod')]: {
        poolAddress: EVERSTAKE_ETHEREUM_POOL_ADDRESSES.thod.pool,
        withdrawTreasuryAddress: EVERSTAKE_ETHEREUM_POOL_ADDRESSES.thod.withdrawTreasury,
        accountingAddress: EVERSTAKE_ETHEREUM_POOL_ADDRESSES.thod.accounting,
        minStakeAmount: stakingAmountSchema.parse('100000000000000000'),
    },
};

export const getEverstakePoolDeployment = (
    networkSymbol: NetworkSymbol,
): EverstakePoolDeployment => {
    const deployment = EVERSTAKE_POOL_DEPLOYMENTS[networkSymbol];

    if (deployment === undefined) {
        throw new Error(`Everstake has no pool contract on ${networkSymbol}`);
    }

    return deployment;
};
