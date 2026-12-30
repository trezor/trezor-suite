import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { toTokenAddress } from '@suite-common/tokens';
import {
    selectBaseCurrency,
    selectFiatRatesByFiatRateKey,
    selectVisibleDeviceAccounts,
} from '@suite-common/wallet-core';
import {
    getContractAddressForNetworkSymbol,
    getFiatRateKey,
    toFiatCurrency,
} from '@suite-common/wallet-utils';
import { BigNumber } from '@trezor/utils';

import { getEarnOpportunityAccounts } from '../assets/earnAssetAccounts';
import { type EarnAsset } from '../assets/earnAssets';
import { type EarnRootState } from '../state/earnSelectors';
import { estimateEarnRewards } from '../utils/earnRewardsUtils';

const NO_STAKED_ACCOUNTS: ReadonlySet<string> = new Set();

export type EarnAssetEstimate = {
    /** In units of the asset, over every account that could put something in. */
    availableAmount: string;
    yearlyFiatAmount: string;
};

/** What the idle balance would earn in a year at the best rate; `null` when it cannot be told. */
export const useEarnAssetEstimate = ({
    bestOpportunity,
    networkSymbol,
    contractAddress,
}: EarnAsset): EarnAssetEstimate | null => {
    const accounts = useSelector(selectVisibleDeviceAccounts);
    const baseCurrency = useSelector(selectBaseCurrency);
    const fiatRateKey = getFiatRateKey(
        networkSymbol,
        baseCurrency,
        contractAddress === null
            ? undefined
            : toTokenAddress(getContractAddressForNetworkSymbol(networkSymbol, contractAddress)),
    );
    const fiatRate = useSelector(
        (state: EarnRootState) => selectFiatRatesByFiatRateKey(state, fiatRateKey)?.rate,
    );

    return useMemo(() => {
        const { rate } = bestOpportunity;
        const availableAmount = getEarnOpportunityAccounts({
            opportunity: bestOpportunity,
            accounts,
            stakedAccountKeys: NO_STAKED_ACCOUNTS,
        })
            .reduce((sum, account) => sum.plus(account.availableAmount), new BigNumber(0))
            .toFixed();
        const yearlyFiatAmount = toFiatCurrency({
            amount: estimateEarnRewards({ amount: availableAmount, rate }),
            rate: fiatRate,
        });

        if (!yearlyFiatAmount || new BigNumber(yearlyFiatAmount).lt(0.01)) return null;

        return { availableAmount, yearlyFiatAmount: yearlyFiatAmount.toString() };
    }, [accounts, bestOpportunity, fiatRate]);
};
