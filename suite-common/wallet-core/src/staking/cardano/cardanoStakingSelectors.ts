import { type AccountKey } from '@suite-common/wallet-types';
import { isPending } from '@suite-common/wallet-utils';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';

import { type AccountsRootState } from '../../accounts/accountsReducer';
import { selectAccountByKey, selectDeviceAccounts } from '../../accounts/accountsSelectors';
import { sortByBlockHeightThenTime } from '../../transactions/retriever/accountsTransactionsSelectors';
import { selectAccountTransactions } from '../../transactions/transactionsSelectors';
import { selectStakeData } from '../shared/stakingSelectors';
import { getStakingDataForNetwork } from '../shared/stakingUtils';
import { type StakeRootState } from '../stakingReducerTypes';
import {
    isCardanoStakedOutsideEverstake,
    isCardanoStakedWithFiveBinaries,
    isCardanoStakingActive,
    isSupportedAdaStakingNetworkSymbol,
} from './cardanoStakingUtils';

const createMemoizedSelector = createWeakMapSelector.withTypes<StakeRootState>();

export const selectVisibleDeviceCardanoAccountsWithStakingByNetworkSymbol = createMemoizedSelector(
    [selectDeviceAccounts, (_state, symbol: NetworkSymbol) => symbol],
    accounts =>
        returnStableArrayIfEmpty(
            accounts.filter(
                account =>
                    account.visible &&
                    isSupportedAdaStakingNetworkSymbol(account.symbol) &&
                    isCardanoStakingActive(account),
            ),
        ),
);

export const selectCardanoStakedBalanceByAccountKey = (
    state: AccountsRootState,
    accountKey: AccountKey,
) => {
    const account = selectAccountByKey(state, accountKey);
    if (account?.networkType !== 'cardano') return null;

    const stakingData = getStakingDataForNetwork(account);

    return stakingData?.autocompoundBalance || '0';
};

export const selectCardanoRewardsBalanceByAccountKey = (
    state: AccountsRootState,
    accountKey: AccountKey,
) => {
    const account = selectAccountByKey(state, accountKey);
    if (account?.networkType !== 'cardano') return null;

    const stakingData = getStakingDataForNetwork(account);

    return stakingData?.restakedReward ?? '0';
};

export const selectIsCardanoStakedWithFiveBinaries = (
    state: AccountsRootState,
    accountKey: AccountKey,
) => {
    const account = selectAccountByKey(state, accountKey);
    if (account?.networkType !== 'cardano') return false;

    return isCardanoStakedWithFiveBinaries(account);
};

export const selectCardanoPoolsInfo = (state: StakeRootState) =>
    returnStableArrayIfEmpty(selectStakeData(state).ada?.pools);

export const selectIsCardanoStakedOutsideEverstake = (
    state: StakeRootState,
    accountKey: AccountKey,
) => {
    const account = selectAccountByKey(state, accountKey);
    if (account?.networkType !== 'cardano') return false;

    const cardanoStakingPool = selectCardanoPoolsInfo(state);

    return isCardanoStakedOutsideEverstake(account, cardanoStakingPool);
};

export const selectFirstCardanoAccountStakedWithFiveBinaries = createMemoizedSelector(
    [selectDeviceAccounts],
    accounts =>
        accounts.find(account => account.visible && isCardanoStakedWithFiveBinaries(account)) ??
        null,
);

export const selectLastConfirmedCardanoStakingTx = createWeakMapSelector(
    [selectAccountTransactions],
    transactions => {
        let latest: WalletAccountTransaction | undefined;

        for (const transaction of transactions) {
            const subtype = transaction.cardanoSpecific?.subtype;
            if (
                subtype === undefined ||
                subtype === 'governance_delegation' ||
                isPending(transaction)
            ) {
                continue;
            }

            if (latest === undefined || sortByBlockHeightThenTime(transaction, latest) < 0) {
                latest = transaction;
            }
        }

        return latest;
    },
);
