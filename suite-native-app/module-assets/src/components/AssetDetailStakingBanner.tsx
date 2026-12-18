import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import { type AssetTableState, selectWalletAssetKey } from '@suite-common/assets';
import type { AssetsStackParamList, AssetsStackRoutes } from '@suite-native/navigation';

import { AssetDetailStakingBannerContent } from './AssetDetailStakingBannerContent';
import {
    type AssetDetailStakingBannerState,
    selectShouldShowAssetDetailStakingBanner,
} from '../assetDetailEarnSelectors';

export const AssetDetailStakingBanner = () => {
    const { networkSymbol, tokenContract } =
        useRoute<RouteProp<AssetsStackParamList, AssetsStackRoutes.AssetDetail>>().params;
    const assetKey = useSelector((state: AssetTableState) =>
        selectWalletAssetKey(state, networkSymbol, tokenContract),
    );
    const shouldShowBanner = useSelector((state: AssetDetailStakingBannerState) =>
        selectShouldShowAssetDetailStakingBanner(state, assetKey),
    );

    if (!shouldShowBanner || assetKey === undefined) {
        return null;
    }

    return <AssetDetailStakingBannerContent assetKey={assetKey} networkSymbol={networkSymbol} />;
};
