import { Translation } from '@suite-native/intl';
import { AppTabsRoutes } from '@suite-native/navigation';

import { setIsTradingExperiencePromoBannerClosed } from '../bannerFlagsSlice';
import { TRADING_EXPERIENCE_PROMO_BANNER_IMAGE } from '../imageSources';
import { AppTabPromoBanner } from './AppTabPromoBanner';

export const TradingExperiencePromoBanner = () => (
    <AppTabPromoBanner
        bannerType="trading-experience"
        title={<Translation id="banner.tradingExperiencePromoBanner.title" />}
        ctaText={<Translation id="banner.tradingExperiencePromoBanner.button" />}
        imageSource={TRADING_EXPERIENCE_PROMO_BANNER_IMAGE}
        target={[AppTabsRoutes.Trading, { tradingType: 'exchange' }]}
        closeAction={setIsTradingExperiencePromoBannerClosed()}
        testID="@home/trading-experience-promo-cta"
    />
);
