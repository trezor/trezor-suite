import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { type AccountsRootState } from '../../accounts/accountsReducer';
import { selectAccountByKey } from '../../accounts/accountsSelectors';
import { DEFAULT_VOTING_OPTION } from '../cardano/cardanoStakingConstants';
import type {
    AccountVotingDelegation,
    VotingDelegationOption,
} from '../cardano/cardanoStakingTypes';
import { getCardanoAccountPoolId, selectBestCardanoPool } from '../cardano/cardanoStakingUtils';
import { type StakeSliceRootState } from '../stakingReducerTypes';

export const selectStake = (state: StakeSliceRootState) => state.wallet.stake;

export const selectStakeDataState = (state: StakeSliceRootState) => selectStake(state).data;

export const selectStakeData = (state: StakeSliceRootState) => selectStakeDataState(state).data;

export const selectStakeAccountKey = (state: StakeSliceRootState) => selectStake(state).accountKey;

export const selectStakeAccount = (
    state: StakeSliceRootState & AccountsRootState,
): Account | undefined => {
    const accountKey = selectStakeAccountKey(state);

    if (!accountKey) return undefined;

    return selectAccountByKey(state, accountKey) ?? undefined;
};

export const selectStakePrecomposedForm = (state: StakeSliceRootState) =>
    selectStake(state).precomposedForm;

/**
 * The selection the user last confirmed, together with the account it was confirmed for. Composing
 * paths pass it to `prepareTxPlan`, which honours it only for that very account; anything reading it
 * to render a selection wants `selectVotingDelegationOption` instead.
 */
export const selectStakeVotingDelegation = (
    state: StakeSliceRootState,
): AccountVotingDelegation | undefined => selectStake(state).votingDelegation;

export const selectVotingDelegationOption = (
    state: StakeSliceRootState,
    accountKey: AccountKey,
): VotingDelegationOption => {
    const votingDelegation = selectStakeVotingDelegation(state);

    return votingDelegation?.accountKey === accountKey
        ? votingDelegation.option
        : DEFAULT_VOTING_OPTION;
};

interface SelectPoolStatsApyProps {
    account?: Account;
    networkSymbol?: NetworkSymbol;
}

export const selectPoolStatsApy = (
    state: StakeSliceRootState,
    { account, networkSymbol }: SelectPoolStatsApyProps,
) => {
    const data = selectStakeData(state);
    const symbol = account?.symbol ?? networkSymbol;

    if (!symbol || !data) {
        return null;
    }

    switch (symbol) {
        case 'eth':
            return data.eth?.stats?.apy ?? null;

        case 'sol':
            return data.sol?.stats?.apy ?? null;

        case 'ada': {
            const poolStats = data.ada?.pools ?? [];
            const accountPoolId = getCardanoAccountPoolId(account);

            if (accountPoolId) {
                // The account's own APY, or null when staked outside Everstake (no pool stats).
                // For the promoted APY, query by networkSymbol instead.
                const poolFromAccount = poolStats.find(pool => pool.id === accountPoolId);

                return poolFromAccount?.apy ?? null;
            }

            // No active delegation (not staking yet, or queried by network) → promote best pool.
            const bestPoolId = selectBestCardanoPool(poolStats).bech32;
            const bestPool = bestPoolId
                ? poolStats.find(pool => pool.id === bestPoolId)
                : undefined;

            return bestPool?.apy ?? null;
        }

        default:
            return null;
    }
};
