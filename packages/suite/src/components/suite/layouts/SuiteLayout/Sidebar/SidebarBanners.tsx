import { useState } from 'react';

import { AnimatePresence } from 'framer-motion';

import {
    UpdateNotificationBanner,
    selectShouldShowUpdateNotificationBanner,
} from '@suite/desktop-update';
import {
    FeedbackFormManager,
    selectShouldShowFeedbackSidebarBanner,
} from '@suite/feature-feedback';
import {
    SuiteSyncPromoBanner,
    selectShouldShowSuiteSyncPromoBanner,
} from '@suite/metadata-migration';
import { type DeviceKey } from '@suite-common/suite-types';
import { Box } from '@trezor/components';
import { zIndices } from '@trezor/theme';

import { useSelector } from '#src/hooks/suite/useSelector';

import {
    NoDeviceEshopSidebarBanner,
    selectShouldShowNoDeviceEshopSidebarBanner,
} from './NoDeviceEshopSidebarBanner';

type SidebarBannersProps = {
    deviceKey: DeviceKey | undefined;
};

export const SidebarBanners = ({ deviceKey }: SidebarBannersProps) => {
    const [isUpdateBannerVisible, setIsUpdateBannerVisible] = useState(true);
    const [isSuiteSyncPromoBannerVisible, setIsSuiteSyncPromoBannerVisible] = useState(true);

    const shouldShowUpdateBanner = useSelector(state =>
        selectShouldShowUpdateNotificationBanner(state, deviceKey),
    );
    const shouldShowFeedbackBanner = useSelector(selectShouldShowFeedbackSidebarBanner);
    const shouldShowSuiteSyncPromoBanner = useSelector(state =>
        selectShouldShowSuiteSyncPromoBanner(state, deviceKey),
    );
    const shouldShowNoDeviceEshopBanner = useSelector(selectShouldShowNoDeviceEshopSidebarBanner);

    const getActiveSidebarBanner = () => {
        if (shouldShowUpdateBanner && isUpdateBannerVisible) {
            return (
                <UpdateNotificationBanner
                    deviceKey={deviceKey}
                    onDismiss={() => setIsUpdateBannerVisible(false)}
                />
            );
        }

        if (shouldShowSuiteSyncPromoBanner && isSuiteSyncPromoBannerVisible) {
            return (
                <SuiteSyncPromoBanner
                    deviceKey={deviceKey}
                    onDismiss={() => setIsSuiteSyncPromoBannerVisible(false)}
                />
            );
        }

        if (shouldShowNoDeviceEshopBanner) {
            return <NoDeviceEshopSidebarBanner />;
        }

        if (shouldShowFeedbackBanner) {
            return <FeedbackFormManager />;
        }

        return null;
    };

    const banner = getActiveSidebarBanner();

    if (!banner) {
        return null;
    }

    return (
        <AnimatePresence>
            <Box
                padding={12}
                minWidth={280}
                position={{ type: 'relative' }}
                zIndex={zIndices.popover}
            >
                {banner}
            </Box>
        </AnimatePresence>
    );
};
