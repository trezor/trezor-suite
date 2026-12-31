import { Translation } from '@suite-native/intl';
import { AppTabsRoutes, EarnStackRoutes } from '@suite-native/navigation';

import { setIsDefiYieldPromoBannerClosed } from '../bannerFlagsSlice';
import { DEFI_YIELD_PROMO_BANNER_IMAGE } from '../imageSources';
import { AppTabPromoBanner } from './AppTabPromoBanner';

export const DefiYieldPromoBanner = () => (
    <AppTabPromoBanner
        bannerType="defi-yield"
        title={<Translation id="banner.yieldPromoBanner.title" />}
        ctaText={<Translation id="banner.yieldPromoBanner.button" />}
        imageSource={DEFI_YIELD_PROMO_BANNER_IMAGE}
        target={[AppTabsRoutes.EarnStack, { screen: EarnStackRoutes.Earn }]}
        closeAction={setIsDefiYieldPromoBannerClosed()}
        testID="@home/defi-yield-promo-cta"
    />
);
