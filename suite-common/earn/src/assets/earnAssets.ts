import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import {
    type StakingProductDescriptor,
    type StakingRateKind,
} from '@suite-common/earn-staking-common';
import {
    getNetwork,
    getNetworkByYieldXyzId,
    getNetworkDisplaySymbol,
} from '@suite-common/wallet-config';
import { type EarnFiatValuation } from '@suite-common/wallet-core';
import { getApyPercent, getContractAddressForNetworkSymbol } from '@suite-common/wallet-utils';
import { isWrappedNativeToken } from '@trezor/network-ethereum-suite-common';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

type EarnOpportunityBase = {
    id: string;
    networkSymbol: NetworkSymbol;
    /** Percent per year; `null` while it is unknown. */
    rate: number | null;
    rateKind: StakingRateKind;
};

export type EarnStakingOpportunity = EarnOpportunityBase & {
    kind: 'staking';
    descriptor: StakingProductDescriptor;
};

export type EarnYieldOpportunity = EarnOpportunityBase & {
    kind: 'yield';
    vault: YieldDtoV2;
};

export type EarnOpportunity = EarnStakingOpportunity | EarnYieldOpportunity;

export type EarnAsset = {
    key: string;
    networkSymbol: NetworkSymbol;
    /** `null` for the native asset of the network. */
    contractAddress: string | null;
    name: string;
    symbol: string;
    opportunities: readonly EarnOpportunity[];
    /** The opportunity with the highest known rate, else the first one. */
    bestOpportunity: EarnOpportunity;
};

export type EarnAssetIdentity = Pick<
    EarnAsset,
    'key' | 'networkSymbol' | 'contractAddress' | 'name' | 'symbol'
>;

// ETH on a layer 2 is the ETH of its settlement layer.
const getNativeAsset = (networkSymbol: NetworkSymbol): EarnAssetIdentity => {
    const assetNetworkSymbol = getNetwork(networkSymbol).settlementLayer ?? networkSymbol;

    return {
        key: assetNetworkSymbol,
        networkSymbol: assetNetworkSymbol,
        contractAddress: null,
        name: getNetwork(assetNetworkSymbol).name,
        symbol: getNetworkDisplaySymbol(assetNetworkSymbol),
    };
};

// A wrapped-native vault takes the native asset, so it is a way to earn with that one. A token is
// one asset on every network that lists it, which its CoinGecko id tells.
const getOpportunityAsset = (opportunity: EarnOpportunity): EarnAssetIdentity => {
    const { networkSymbol } = opportunity;

    if (opportunity.kind === 'staking') return getNativeAsset(networkSymbol);

    const { token } = opportunity.vault;

    if (!token.address || isWrappedNativeToken(networkSymbol, token.address)) {
        return getNativeAsset(networkSymbol);
    }

    return {
        key: token.coinGeckoId ?? `${networkSymbol}-${token.address.toLowerCase()}`,
        networkSymbol,
        contractAddress: token.address,
        name: token.name,
        symbol: token.symbol,
    };
};

const compareByRateDesc = (a: EarnOpportunity, b: EarnOpportunity) =>
    (b.rate ?? -1) - (a.rate ?? -1);

/** Yield vaults of the networks Suite knows, as opportunities. */
export const getYieldEarnOpportunities = (
    vaults: readonly YieldDtoV2[],
): readonly EarnYieldOpportunity[] =>
    vaults.flatMap(vault => {
        const network = getNetworkByYieldXyzId(vault.network);

        if (!network) return [];

        return [
            {
                kind: 'yield' as const,
                id: vault.id,
                networkSymbol: network.symbol,
                rate: getApyPercent(vault.rewardRate.total),
                rateKind: 'apy' as const,
                vault,
            },
        ];
    });

/** One asset per thing the user can hold, in the order its first opportunity comes in. */
export const groupEarnOpportunitiesByAsset = (
    opportunities: readonly EarnOpportunity[],
): readonly EarnAsset[] => {
    const assets = new Map<string, EarnAssetIdentity & { opportunities: EarnOpportunity[] }>();

    opportunities.forEach(opportunity => {
        const asset = getOpportunityAsset(opportunity);
        const known = assets.get(asset.key);

        if (known) {
            known.opportunities.push(opportunity);
        } else {
            assets.set(asset.key, { ...asset, opportunities: [opportunity] });
        }
    });

    return [...assets.values()].flatMap(asset => {
        const [bestOpportunity] = asset.opportunities.toSorted(compareByRateDesc);

        return bestOpportunity ? [{ ...asset, bestOpportunity }] : [];
    });
};

export type EarnAssetFiatAmount = EarnAssetIdentity & { fiatAmount: string };

/** What each asset earns on, the largest first; a valuation without a rate is left out. */
export const getEarnFiatAmountsByAsset = (
    valuations: readonly EarnFiatValuation[],
    yieldOpportunities: readonly EarnYieldOpportunity[],
): readonly EarnAssetFiatAmount[] => {
    const amounts = new Map<string, { asset: EarnAssetIdentity; fiatAmount: BigNumber }>();

    valuations.forEach(({ tickerId, fiatAmount }) => {
        if (fiatAmount === null) return;

        const { symbol: networkSymbol, tokenAddress } = tickerId;
        const vaultOpportunity =
            tokenAddress &&
            yieldOpportunities.find(
                ({ networkSymbol: vaultNetworkSymbol, vault }) =>
                    vaultNetworkSymbol === networkSymbol &&
                    vault.token.address !== undefined &&
                    getContractAddressForNetworkSymbol(networkSymbol, vault.token.address) ===
                        getContractAddressForNetworkSymbol(networkSymbol, tokenAddress),
            );
        const asset = vaultOpportunity
            ? getOpportunityAsset(vaultOpportunity)
            : getNativeAsset(networkSymbol);

        amounts.set(asset.key, {
            asset,
            fiatAmount: (amounts.get(asset.key)?.fiatAmount ?? new BigNumber(0)).plus(fiatAmount),
        });
    });

    return [...amounts.values()]
        .filter(({ fiatAmount }) => fiatAmount.gt(0))
        .toSorted((a, b) => b.fiatAmount.comparedTo(a.fiatAmount) ?? 0)
        .map(({ asset, fiatAmount }) => ({ ...asset, fiatAmount: fiatAmount.toFixed() }));
};
