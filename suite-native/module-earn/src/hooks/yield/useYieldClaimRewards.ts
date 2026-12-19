import { useCallback, useMemo } from 'react';
import { useSelector } from 'react-redux';

import {
    useExtendMerklRewardsWithFiat,
    useGetMerklRewards,
    useGetMerklRewardsQueryEntries,
} from '@suite-common/earn-stablecoin-api';
import {
    type StablecoinYieldAccountRewards,
    getStablecoinYieldAccountRewards,
    selectBaseCurrency,
    selectCurrentFiatRates,
    useMissingRateTickersQuery,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';

type UseYieldClaimRewardsParams = {
    account: Account | null;
};

export const useYieldClaimRewards = ({ account }: UseYieldClaimRewardsParams) => {
    const currentFiatRates = useSelector(selectCurrentFiatRates);
    const fiatCurrency = useSelector(selectBaseCurrency);
    const accounts = useMemo(() => (account ? [account] : []), [account]);
    const merklRewardsQueryEntries = useGetMerklRewardsQueryEntries(accounts);

    const {
        data: chainsRewards,
        isLoading: isMerklRewardsLoading,
        isError: isClaimRewardsError,
        refetch: refetchMerklRewards,
        waitForMerklToResolveClaim,
    } = useGetMerklRewards(merklRewardsQueryEntries);

    const { chainsRewardsWithFiat, missingRateTickers } = useExtendMerklRewardsWithFiat({
        chainsRewards,
        baseCurrency: fiatCurrency,
        currentFiatRates,
    });

    const missingRateTickersQuery = useMissingRateTickersQuery({
        missingRateTickers,
        baseCurrencyCode: fiatCurrency,
    });

    const accountRewards: StablecoinYieldAccountRewards | null = useMemo(() => {
        if (!account || isClaimRewardsError) {
            return null;
        }

        return getStablecoinYieldAccountRewards({
            account,
            chainsRewardsWithFiat,
        });
    }, [account, chainsRewardsWithFiat, isClaimRewardsError]);
    const waitForClaimRewardsToResolve = useCallback(async () => {
        try {
            await waitForMerklToResolveClaim();
        } finally {
            await refetchMerklRewards();
        }
    }, [refetchMerklRewards, waitForMerklToResolveClaim]);

    return useMemo(
        () => ({
            accountRewards,
            isClaimRewardsError,
            refetchClaimRewards: refetchMerklRewards,
            isClaimRewardsFiatLoading: missingRateTickersQuery.isLoading,
            isClaimRewardsLoading: merklRewardsQueryEntries.length > 0 && isMerklRewardsLoading,
            waitForMerklToResolveClaim: waitForClaimRewardsToResolve,
        }),
        [
            accountRewards,
            isClaimRewardsError,
            refetchMerklRewards,
            isMerklRewardsLoading,
            merklRewardsQueryEntries.length,
            missingRateTickersQuery.isLoading,
            waitForClaimRewardsToResolve,
        ],
    );
};
