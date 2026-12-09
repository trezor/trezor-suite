import { useSelector } from 'react-redux';

import {
    type StakingRootState,
    formatStakingAmount,
    selectStakingAccountTotals,
} from '@suite-common/earn-staking';
import { useSolanaRewardsTotal } from '@suite-common/earn-staking-api';
import { getNetworkType } from '@suite-common/wallet-config';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { asAmountSubunit, subunitsToUnits } from '@suite-common/wallet-utils';
import { type AccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

const NON_SOLANA_PLACEHOLDER_ACCOUNT = {
    symbol: asNetworkSymbol('btc'),
    descriptor: '' as AccountDescriptor,
} as const;

export const useStakingTotalRewards = (accountKey: AccountKey) => {
    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );
    const totals = useSelector((state: StakingRootState) =>
        selectStakingAccountTotals(state, accountKey),
    );

    const solanaRewardsTotalQuery = useSolanaRewardsTotal(
        account ?? NON_SOLANA_PLACEHOLDER_ACCOUNT,
    );

    // Only mainnet 'sol' is served by the Earn rewards API.
    // Other networks show the rewards of their position.
    if (account?.symbol === 'sol') {
        const totalRewards = subunitsToUnits({
            value: asAmountSubunit(new BigNumber(solanaRewardsTotalQuery.data ?? '0')),
            symbol: account.symbol,
        }).toString();

        return { totalRewards, isTotalRewardsLoading: solanaRewardsTotalQuery.isLoading };
    }

    // A Solana position's rewards estimate the next epoch, which is no total: a Solana network
    // the rewards API does not serve shows none.
    if (account && getNetworkType(account.symbol) === 'solana') {
        return { totalRewards: '0', isTotalRewardsLoading: false };
    }

    const totalRewards = account
        ? formatStakingAmount({ amount: totals.rewards, networkSymbol: account.symbol })
        : '0';

    return { totalRewards, isTotalRewardsLoading: false };
};
