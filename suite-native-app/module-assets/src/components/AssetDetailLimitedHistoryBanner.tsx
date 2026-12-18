import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import { type AssetDetailState, selectIsWalletAssetHistoryLimited } from '@suite-common/assets';
import { type NetworkType, getNetworkType } from '@suite-common/wallet-config';
import { BannerFull } from '@suite-native/atoms';
import {
    type BannerFlagsSliceRootState,
    selectIsLimitedHistoryBannerVisible,
    setIsSolanaLimitedHistoryBannerClosed,
    setIsStellarLimitedHistoryBannerClosed,
} from '@suite-native/banners';
import { Translation, type TxKeyPath } from '@suite-native/intl';
import { type AssetsStackParamList, type AssetsStackRoutes } from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type LimitedHistoryBanner = {
    close: () => { type: string };
    titleId: TxKeyPath;
    descriptionId: TxKeyPath;
    confirmButtonId: TxKeyPath;
};

const limitedHistoryBanners: Partial<Record<NetworkType, LimitedHistoryBanner>> = {
    stellar: {
        close: setIsStellarLimitedHistoryBannerClosed,
        titleId: 'banner.stellarLimitedHistoryBanner.title',
        descriptionId: 'banner.stellarLimitedHistoryBanner.description',
        confirmButtonId: 'banner.stellarLimitedHistoryBanner.confirmButton',
    },
    solana: {
        close: setIsSolanaLimitedHistoryBannerClosed,
        titleId: 'banner.solanaLimitedHistoryBanner.title',
        descriptionId: 'banner.solanaLimitedHistoryBanner.description',
        confirmButtonId: 'banner.solanaLimitedHistoryBanner.confirmButton',
    },
};

export const AssetDetailLimitedHistoryBanner = () => {
    const { networkSymbol, tokenContract } =
        useRoute<RouteProp<AssetsStackParamList, AssetsStackRoutes.AssetDetail>>().params;
    const networkType = getNetworkType(networkSymbol);
    const isLimitedHistoryBannerVisible = useSelector((state: BannerFlagsSliceRootState) =>
        selectIsLimitedHistoryBannerVisible(state, networkType),
    );
    const isWalletAssetHistoryLimited = useSelector((state: AssetDetailState) =>
        selectIsWalletAssetHistoryLimited(state, networkSymbol, tokenContract),
    );
    const banner = limitedHistoryBanners[networkType];
    const { dispatch } = useServices(injectDispatch);

    if (!isLimitedHistoryBannerVisible || !isWalletAssetHistoryLimited || banner === undefined) {
        return null;
    }

    return (
        <BannerFull
            marginHorizontal="sp20"
            intent="info"
            iconName="warningCircle"
            title={<Translation id={banner.titleId} />}
            description={<Translation id={banner.descriptionId} />}
            primaryButtonLabel={<Translation id={banner.confirmButtonId} />}
            onPressPrimaryButton={() => dispatch(banner.close())}
        />
    );
};
