import { useMemo } from 'react';

import { toTokenAddress } from '@suite-common/tokens';
import { getNetworkByEvmChainId } from '@suite-common/wallet-config';
import { type RatesByKey, type TickerId, asBaseCurrencyAmount } from '@suite-common/wallet-types';
import {
    asAmountSubunit,
    getContractAddressForNetworkSymbol,
    getFiatRateKey,
    getTickerFromFiatRateKey,
    subunitsToUnits,
    toFiatCurrency,
} from '@suite-common/wallet-utils';
import { type BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { BigNumber } from '@trezor/utils';

import { type MerklChainsRewards } from './useGetMerklRewards';

export function extendMerklRewardsWithFiat(
    chainsRewards: MerklChainsRewards = [],
    baseCurrency: BaseCurrencyCode,
    currentFiatRates: RatesByKey | undefined,
) {
    const toFiatFromSubunits = (
        valueInSubunits: BigNumber,
        decimals: number,
        rate: number | undefined,
    ) => {
        if (rate === undefined) {
            return null;
        }

        return toFiatCurrency({
            amount: subunitsToUnits({
                value: asAmountSubunit(valueInSubunits),
                decimals,
            }),
            rate,
        });
    };

    const missingRateTickers: TickerId[] = [];
    const chainsRewardsWithFiat = chainsRewards
        .map(({ chainId, rewards, ...rest }) => {
            const network = getNetworkByEvmChainId(chainId);

            const rewardsWithFiat = rewards.map(reward => {
                // The claim pays `amount - claimed`. The `claimable` from the API is also reduced by
                // `pending`, which is not part of `amount`.
                const claimable = asBaseCurrencyAmount(
                    new BigNumber(reward.amount).minus(reward.claimed),
                );

                if (!network) {
                    return {
                        ...reward,
                        claimable,
                        fiat: { claimable: null },
                    };
                }

                const tokenAddress = getContractAddressForNetworkSymbol(
                    network.symbol,
                    reward.token.address,
                );
                const fiatRateKey = getFiatRateKey(
                    network.symbol,
                    baseCurrency,
                    toTokenAddress(tokenAddress),
                );
                const rate = currentFiatRates?.[fiatRateKey]?.rate;
                const ticker = getTickerFromFiatRateKey(fiatRateKey);

                if (rate === undefined && ticker) {
                    missingRateTickers.push(ticker);
                }

                return {
                    ...reward,
                    claimable,
                    fiat: {
                        claimable: toFiatFromSubunits(claimable, reward.token.decimals, rate),
                    },
                };
            });

            return {
                ...rest,
                chainId,
                rewards: rewardsWithFiat,
            };
        })
        .filter(chainRewards => chainRewards.rewards.length > 0);

    return {
        chainsRewardsWithFiat,
        missingRateTickers,
    };
}

interface UseExtendMerklRewardsWithFiatProps {
    chainsRewards?: MerklChainsRewards;
    baseCurrency: BaseCurrencyCode;
    currentFiatRates: RatesByKey | undefined;
}

export function useExtendMerklRewardsWithFiat({
    chainsRewards,
    baseCurrency,
    currentFiatRates,
}: UseExtendMerklRewardsWithFiatProps) {
    return useMemo(
        () => extendMerklRewardsWithFiat(chainsRewards, baseCurrency, currentFiatRates),
        [chainsRewards, baseCurrency, currentFiatRates],
    );
}

export type ChainRewardsWithFiat = ReturnType<
    typeof extendMerklRewardsWithFiat
>['chainsRewardsWithFiat'][number];
