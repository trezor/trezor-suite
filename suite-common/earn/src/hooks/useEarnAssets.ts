import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import {
    type StakingPromoRootState,
    getStakingProductInfoQueryOptions,
    injectStakingProductRepository,
    selectStakingPromoProductDescriptors,
} from '@suite-common/earn-staking';
import { getStakingPositionRate } from '@suite-common/earn-staking-common';
import { useQueries } from '@suite-common/react-query';
import {
    selectDeviceSupportedNetworks,
    selectVisibleDeviceAccounts,
    useYieldOpportunities,
} from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';

import {
    type EarnAsset,
    getYieldEarnOpportunities,
    groupEarnOpportunitiesByAsset,
} from '../assets/earnAssets';
import { type EarnRootState } from '../state/earnSelectors';

export type EarnAssetsRootState = EarnRootState & StakingPromoRootState;

type UseEarnAssetsParams = {
    areTestnetsEnabled: boolean;
    isStakingHidden: boolean;
    isYieldHidden: boolean;
};

type UseEarnAssetsResult = {
    assets: readonly EarnAsset[];
    isYieldLoading: boolean;
    isYieldError: boolean;
    refetchYield: () => void;
};

export const useEarnAssets = ({
    areTestnetsEnabled,
    isStakingHidden,
    isYieldHidden,
}: UseEarnAssetsParams): UseEarnAssetsResult => {
    const deps = useServices(injectStakingProductRepository);
    const descriptors = useSelector((state: EarnAssetsRootState) =>
        selectStakingPromoProductDescriptors(state, areTestnetsEnabled),
    );
    const supportedNetworks = useSelector(selectDeviceSupportedNetworks);
    const accounts = useSelector(selectVisibleDeviceAccounts);
    const { yieldOpportunities, isLoading, isError, refetch } = useYieldOpportunities();

    const productInfos = useQueries({
        queries: descriptors.map(({ id }) => ({
            ...getStakingProductInfoQueryOptions({ ...deps, productId: id }),
            enabled: false,
        })),
        combine: results => results.map(({ data }) => data ?? null),
    });

    const assets = useMemo(() => {
        const isReachable = ({ networkSymbol }: Pick<EarnAsset, 'networkSymbol'>) =>
            supportedNetworks.includes(networkSymbol) ||
            accounts.some(({ symbol }) => symbol === networkSymbol);

        const stakingOpportunities = descriptors.map((descriptor, index) => ({
            kind: 'staking' as const,
            id: descriptor.id,
            networkSymbol: descriptor.networkSymbol,
            rate: getStakingPositionRate({
                position: null,
                productInfo: productInfos[index] ?? null,
            }),
            rateKind: descriptor.rateKind,
            descriptor,
        }));

        return groupEarnOpportunitiesByAsset(
            [
                ...(isStakingHidden ? [] : stakingOpportunities),
                ...(isYieldHidden ? [] : getYieldEarnOpportunities(yieldOpportunities)),
            ].filter(isReachable),
        );
    }, [
        accounts,
        descriptors,
        isStakingHidden,
        isYieldHidden,
        productInfos,
        supportedNetworks,
        yieldOpportunities,
    ]);

    return {
        assets,
        isYieldLoading: isLoading && !isYieldHidden,
        isYieldError: isError && !isYieldHidden,
        refetchYield: refetch,
    };
};
