import { type AccountKey } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';

import { type AccountsRootState } from '../../accounts/accountsReducer';
import { selectAccountByKey, selectDeviceAccounts } from '../../accounts/accountsSelectors';
import { getStakingDataForNetwork } from '../shared/stakingUtils';
import { type StakeRootState } from '../stakingReducerTypes';
import {
    type TronStakeRootState,
    type TronStakeState,
    type TronStakeTxReviewState,
    getInitialTronStakeSession,
} from './tronStakingReducer';
import { type TronFlow } from './tronStakingTypes';
import {
    getTronAvailableVotingPower,
    getTronPendingUnstakeBalance,
    getTronTotalVotingPower,
    getTronUnstakingBatches,
    getTronVotes,
    getTronWithdrawableBalance,
    isTronStakingActive,
} from './tronStakingUtils';

const createMemoizedSelector = createWeakMapSelector.withTypes<StakeRootState>();

export const selectVisibleDeviceTronAccountsWithStakingByNetworkSymbol = createMemoizedSelector(
    [selectDeviceAccounts, (_state, symbol: NetworkSymbol) => symbol],
    accounts =>
        returnStableArrayIfEmpty(
            accounts.filter(
                account =>
                    account.visible && account.symbol === 'trx' && isTronStakingActive(account),
            ),
        ),
);

export const selectTronAccountHasStaked = (state: AccountsRootState, accountKey: AccountKey) => {
    const account = selectAccountByKey(state, accountKey);
    if (account?.networkType !== 'tron') return false;

    return isTronStakingActive(account);
};

export const selectTronStakedBalanceByAccountKey = (
    state: AccountsRootState,
    accountKey: AccountKey,
) => {
    const account = selectAccountByKey(state, accountKey);
    if (account?.networkType !== 'tron') return null;

    const stakingData = getStakingDataForNetwork(account);

    return stakingData?.autocompoundBalance ?? '0';
};

export const selectTronRewardsBalanceByAccountKey = (
    state: AccountsRootState,
    accountKey: AccountKey,
) => {
    const account = selectAccountByKey(state, accountKey);
    if (account?.networkType !== 'tron') return null;

    const stakingData = getStakingDataForNetwork(account);

    return stakingData?.restakedReward ?? '0';
};

/** TRX whose unfreeze window has elapsed and is ready to be withdrawn. */
export const selectTronUnstakedBalanceByAccountKey = (
    state: AccountsRootState,
    accountKey: AccountKey,
) => {
    const account = selectAccountByKey(state, accountKey);
    if (account?.networkType !== 'tron') return '0';

    return getTronWithdrawableBalance(account);
};

/** TRX still in the unfreeze queue (being unstaked, not yet withdrawable). */
export const selectTronPendingUnstakeBalanceByAccountKey = (
    state: AccountsRootState,
    accountKey: AccountKey,
    nowSeconds?: number,
) => {
    const account = selectAccountByKey(state, accountKey);
    if (account?.networkType !== 'tron') return '0';

    return getTronPendingUnstakeBalance(account, nowSeconds);
};

export const selectTronUnstakingBatchesByAccountKey = createMemoizedSelector(
    [selectAccountByKey],
    account =>
        returnStableArrayIfEmpty(
            account?.networkType === 'tron' ? getTronUnstakingBatches(account) : [],
        ),
);

export const selectTronVotesByAccountKey = (state: AccountsRootState, accountKey: AccountKey) => {
    const account = selectAccountByKey(state, accountKey);

    const votes = account?.networkType === 'tron' ? getTronVotes(account) : undefined;

    return returnStableArrayIfEmpty(votes);
};

export const selectTronTotalVotingPowerByAccountKey = (
    state: AccountsRootState,
    accountKey: AccountKey,
) => {
    const account = selectAccountByKey(state, accountKey);
    if (account?.networkType !== 'tron') return '0';

    return getTronTotalVotingPower(account);
};

export const selectTronAvailableVotingPowerByAccountKey = (
    state: AccountsRootState,
    accountKey: AccountKey,
) => {
    const account = selectAccountByKey(state, accountKey);
    if (account?.networkType !== 'tron') return '0';

    return getTronAvailableVotingPower(account);
};

export const selectTronStakeSession = (
    state: TronStakeRootState,
    accountKey: AccountKey,
    flow: TronFlow,
): TronStakeState =>
    state.wallet.tronStake.sessions[accountKey]?.[flow] ?? getInitialTronStakeSession(flow);

export const selectTronStakeTxReview = (state: TronStakeRootState): TronStakeTxReviewState =>
    state.wallet.tronStake.txReview;

export const selectTronStakeTxReviewSerializedTx = (state: TronStakeRootState) =>
    selectTronStakeTxReview(state).serializedTx;
