import { useSelector } from 'react-redux';

import {
    formatStakingAmount,
    getStakingPositionTotalRewards,
    isLifetimeStakingRewardsTotal,
    useStakingAccountPosition,
} from '@suite-common/earn-staking';
import { useSolanaRewardsTotal } from '@suite-common/earn-staking-api';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { type AccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

const NON_SOLANA_PLACEHOLDER_ACCOUNT = {
    symbol: asNetworkSymbol('btc'),
    descriptor: '' as AccountDescriptor,
} as const;

export type StakingTotalRewards = {
    totalRewards: string | null;
    isTotalRewardsLoading: boolean;
};

export const useStakingTotalRewards = (accountKey: AccountKey): StakingTotalRewards => {
    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    const { descriptor, position } = useStakingAccountPosition(accountKey);

    const lifetimeRewardsQuery = useSolanaRewardsTotal(account ?? NON_SOLANA_PLACEHOLDER_ACCOUNT, {
        enabled:
            descriptor !== null && position !== null && isLifetimeStakingRewardsTotal(descriptor),
    });

    if (!account || descriptor === null || position === null) {
        return { totalRewards: null, isTotalRewardsLoading: false };
    }

    const totalRewards = getStakingPositionTotalRewards({
        descriptor,
        position,
        lifetimeRewards: {
            amount: lifetimeRewardsQuery.data,
            isLoading: lifetimeRewardsQuery.isLoading,
        },
    });

    switch (totalRewards.kind) {
        case 'loading':
            return { totalRewards: null, isTotalRewardsLoading: true };
        case 'unavailable':
            return { totalRewards: null, isTotalRewardsLoading: false };
        default:
            return {
                totalRewards: formatStakingAmount({
                    amount: totalRewards.amount,
                    networkSymbol: account.symbol,
                }),
                isTotalRewardsLoading: false,
            };
    }
};
