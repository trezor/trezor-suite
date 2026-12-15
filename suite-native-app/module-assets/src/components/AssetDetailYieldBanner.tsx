import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import { events } from '@suite-common/analytics';
import {
    type AssetTableState,
    selectWalletAssetKey,
    selectWalletAssetTokenDecimals,
    selectWalletAssetTokenSymbol,
} from '@suite-common/assets';
import { useYieldVaultApy } from '@suite-common/earn-stablecoin';
import { type DeviceKey } from '@suite-common/suite-types';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { injectNativeAnalytics } from '@suite-native/analytics';
import { AssetSymbol } from '@suite-native/assets';
import { Box } from '@suite-native/atoms';
import {
    type BannerFlagsSliceRootState,
    EarnPromoBanner,
    selectIsTokenYieldBannerClosed,
    setIsTokenYieldBannerClosed,
} from '@suite-native/banners';
import { useFormattedEarnRate } from '@suite-native/earn';
import { Translation } from '@suite-native/intl';
import type { AssetsStackParamList, AssetsStackRoutes } from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useResetToEarn } from './useResetToEarn';

type AssetDetailYieldBannerProps = {
    deviceKey: DeviceKey | undefined;
};

export const AssetDetailYieldBanner = ({ deviceKey }: AssetDetailYieldBannerProps) => {
    const { networkSymbol, tokenContract } =
        useRoute<RouteProp<AssetsStackParamList, AssetsStackRoutes.AssetDetail>>().params;
    const assetKey = useSelector((state: AssetTableState) =>
        selectWalletAssetKey(state, networkSymbol, tokenContract),
    );
    const tokenSymbol = useSelector((state: AssetTableState) =>
        selectWalletAssetTokenSymbol(state, assetKey, undefined, deviceKey),
    );
    const tokenDecimals = useSelector((state: AssetTableState) =>
        selectWalletAssetTokenDecimals(state, assetKey, undefined, deviceKey),
    );
    const bannerKey = `${networkSymbol}-${tokenContract?.toLowerCase()}`;
    const isBannerClosed = useSelector((state: BannerFlagsSliceRootState) =>
        selectIsTokenYieldBannerClosed(state, bannerKey),
    );
    const apy = useYieldVaultApy({
        symbol: networkSymbol,
        contractAddress: tokenContract,
        tokenSymbol,
        tokenDecimals,
    });
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);
    const formattedApy = useFormattedEarnRate(apy);
    const resetToEarn = useResetToEarn();

    if (
        tokenContract === undefined ||
        assetKey === undefined ||
        isBannerClosed ||
        apy === null ||
        !isApyAvailable(apy)
    ) {
        return null;
    }

    const reportYieldNavigate = (action: 'continue' | 'cancel') =>
        analytics.report({
            type: events.yieldNavigateEvent.name,
            payload: {
                action,
                from: 'asset-detail-banner',
                to: 'earn-dashboard',
                networkSymbol,
            },
        });

    const goToEarn = () => {
        reportYieldNavigate('continue');
        resetToEarn();
    };
    const close = () => {
        dispatch(setIsTokenYieldBannerClosed(bannerKey));
        reportYieldNavigate('cancel');
    };

    return (
        <Box paddingHorizontal="sp20" testID="@asset-detail/yield-banner">
            <EarnPromoBanner
                symbol={networkSymbol}
                title={
                    <Translation
                        id="earn.promoStakeBanner.title"
                        values={{
                            apy: formattedApy,
                            symbol: (
                                // Nested Text does not inherit the banner's text style.
                                <AssetSymbol
                                    isTruncated
                                    networkSymbol={networkSymbol}
                                    contractAddress={tokenContract}
                                    color="contentBrand"
                                />
                            ),
                        }}
                    />
                }
                description={
                    <Translation
                        id="moduleAssets.assetDetailScreen.yieldBanner.description"
                        values={{
                            symbol: (
                                <AssetSymbol
                                    isTruncated
                                    networkSymbol={networkSymbol}
                                    contractAddress={tokenContract}
                                    variant="body-sm"
                                    color="contentBrand"
                                />
                            ),
                        }}
                    />
                }
                onExplore={goToEarn}
                onClose={close}
            />
        </Box>
    );
};
