import React from 'react';
import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectDeviceId,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { noQuotaLeftWarningDismissed } from '@suite-common/suite-sync-quota-manager';
import { AnimatedBannerFull } from '@suite-native/atoms';
import { Translation, useTranslate } from '@suite-native/intl';
import { SUITE_MOBILE_SUPPORT_URL, useOpenLink } from '@suite-native/link';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

export const OutOfQuotaAlert = () => {
    const { dispatch } = useServices(injectDispatch);
    const openLink = useOpenLink();
    const { translate } = useTranslate();

    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceId = useSelector((state: DeviceRootState) =>
        selectDeviceId(state, selectedDeviceKey),
    );

    if (!deviceId) return null;

    const handleDismiss = () => {
        dispatch(noQuotaLeftWarningDismissed({ deviceId }));
    };

    const handleContactSupport = () => {
        openLink(SUITE_MOBILE_SUPPORT_URL);
    };

    return (
        <AnimatedBannerFull
            intent="info"
            iconName="info"
            title={<Translation id="generic.banners.outOfSuiteSyncQuota.title" />}
            description={<Translation id="generic.banners.outOfSuiteSyncQuota.subtitle" />}
            primaryButtonLabel={translate('generic.banners.outOfSuiteSyncQuota.cta')}
            onPressPrimaryButton={handleContactSupport}
            secondaryButtonLabel={translate('generic.banners.outOfSuiteSyncQuota.dismiss')}
            onPressSecondaryButton={handleDismiss}
        />
    );
};
