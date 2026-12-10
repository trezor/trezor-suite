import { AnimatePresence, motion } from 'framer-motion';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { selectFlags, setFlag } from '@suite/flags';
import { selectIsRegionRestricted } from '@suite/regions';
import { selectSelectedDevice } from '@suite-common/device';
import { Feature, selectFeaturesConfig } from '@suite-common/message-system';
import { type Feature as MessageFeature } from '@suite-common/suite-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { selectDiscoveryOverallStatus } from '#src/utils/wallet/selectDiscoveryOverallStatus';

import { BannerCarousel, type CarouselBanner } from './BannerCarousel';
import { type DashboardBannerType, isDashboardBannerType } from './dashboardBannerTypes';
import { DASHBOARD_BANNERS } from './dashboardBanners';
import { selectShouldShowOnboardingFeedbackBanner } from '../OnboardingFeedbackBanner/onboardingFeedbackBannerSelectors';
import { bannerAnimationConfig } from '../banner-animations';

const isCarouselBannerKey = (key: string): key is DashboardBannerType => isDashboardBannerType(key);

export const DashboardPromoBanner = () => {
    const discoveryStatus = useSelector(selectDiscoveryOverallStatus);
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const isDiscoveryEmpty = discoveryStatus?.type === 'discovery-empty';
    const flags = useSelector(selectFlags);
    const selectedDevice = useSelector(selectSelectedDevice);
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const isOnboardingFeedbackBannerShown = useSelector(selectShouldShowOnboardingFeedbackBanner);

    const allPromoBanners = useSelector(state =>
        selectFeaturesConfig(state, Feature.banners.dashboard.promo),
    );

    const deduplicatedBanners = allPromoBanners
        .map(message => message?.feature?.[0])
        .reduce<MessageFeature[]>((acc, feature) => {
            const isAlreadyPresent = acc?.some(
                previousFeature => previousFeature?.visibleBanner === feature?.visibleBanner,
            );

            if (feature?.visibleBanner && !isAlreadyPresent) {
                return [...acc, feature];
            }

            return acc;
        }, []);

    const eligibilityContext = { selectedDevice, isRegionRestricted };

    const eligibleBannerTypes = deduplicatedBanners.reduce<DashboardBannerType[]>(
        (acc, feature) => {
            const visibleBanner = feature?.visibleBanner;

            if (
                !isDashboardBannerType(visibleBanner) ||
                visibleBanner === null ||
                feature?.flag !== true ||
                acc.includes(visibleBanner)
            ) {
                return acc;
            }

            const banner = DASHBOARD_BANNERS[visibleBanner];
            const isEligible =
                flags[banner.flag] && (banner.isEligible?.(eligibilityContext) ?? true);

            return isEligible ? [...acc, visibleBanner] : acc;
        },
        [],
    );

    const handleCarouselClose = (key: string) => {
        if (!isCarouselBannerKey(key)) return;

        analytics.report({
            type: events.promoDashboardBannerEvent.name,
            payload: {
                action: 'close',
                bannerType: key,
            },
        });

        eligibleBannerTypes.forEach(bannerType => {
            dispatch(setFlag({ key: DASHBOARD_BANNERS[bannerType].flag, value: false }));
        });
    };

    const handleBannerCTAClick = (key: string) => {
        if (!isCarouselBannerKey(key)) return;

        analytics.report({
            type: events.promoDashboardBannerEvent.name,
            payload: {
                action: 'cta',
                bannerType: key,
            },
        });
    };

    const carouselBanners: CarouselBanner[] = eligibleBannerTypes.map(bannerType => ({
        key: bannerType,
        render: handlers => DASHBOARD_BANNERS[bannerType].render(handlers),
    }));

    const hasEligibleBanner = carouselBanners.length > 0;

    // The onboarding feedback banner takes precedence over the promo banner.
    const shouldRenderBanner =
        !isDiscoveryEmpty && !isOnboardingFeedbackBannerShown && hasEligibleBanner;

    return (
        <AnimatePresence>
            {shouldRenderBanner && (
                <motion.div key="dashboard-promo-banner" {...bannerAnimationConfig}>
                    <BannerCarousel
                        banners={carouselBanners}
                        onClose={handleCarouselClose}
                        onCTAClick={handleBannerCTAClick}
                    />
                </motion.div>
            )}
        </AnimatePresence>
    );
};
