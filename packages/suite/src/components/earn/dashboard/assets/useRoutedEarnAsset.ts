import { selectRouterParams } from '@suite/router';

import { useSelector } from '#src/hooks/suite/useSelector';

import { useEarnDashboardAssets } from './useEarnDashboardAssets';

export const useRoutedEarnAsset = () => {
    const { assets, isYieldLoading } = useEarnDashboardAssets();
    const params = useSelector(selectRouterParams);
    const networkSymbol = params && 'symbol' in params ? params.symbol : undefined;
    const contractAddress =
        params && 'contractAddress' in params ? params.contractAddress?.toLowerCase() : undefined;

    const asset = assets.find(
        candidate =>
            candidate.networkSymbol === networkSymbol &&
            candidate.contractAddress?.toLowerCase() === contractAddress,
    );

    return { asset, isLoading: isYieldLoading };
};
