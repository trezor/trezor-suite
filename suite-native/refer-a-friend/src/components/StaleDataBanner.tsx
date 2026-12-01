import { useSelector } from 'react-redux';

import { events } from '@suite-common/analytics';
import { selectIsDeviceConnected, selectSelectedDeviceLabelOrName } from '@suite-common/device';
import {
    deriveReferralKeyThunk,
    selectReferralStaleDataReason,
} from '@suite-common/refer-a-friend';
import { injectNativeAnalytics } from '@suite-native/analytics';
import { BannerFull } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';

import { useReferralDeviceAction } from '../hooks/useReferralDeviceAction';

/**
 * Shown above the last saved data of a joined wallet, when they could not be updated.
 */
export const StaleDataBanner = () => {
    const staleDataReason = useSelector(selectReferralStaleDataReason);
    const isDeviceConnected = useSelector(selectIsDeviceConnected);
    const deviceName = useSelector(selectSelectedDeviceLabelOrName);

    const runReferralDeviceAction = useReferralDeviceAction();
    const { analytics } = useServices(injectNativeAnalytics);

    if (staleDataReason === null) {
        return null;
    }

    // Both button labels load the rewards, the device connection is part of the flow.
    const loadRewards = () => {
        analytics.report({
            type: events.promoReferAFriendEvent.name,
            payload: { action: 'load-rewards' },
        });
        runReferralDeviceAction(deriveReferralKeyThunk);
    };

    if (staleDataReason === 'apiError') {
        return (
            <BannerFull
                title={<Translation id="referAFriend.errors.updateFailed.title" />}
                description={<Translation id="referAFriend.errors.updateFailed.description" />}
                intent="warning"
            />
        );
    }

    // The key is missing, it has to be derived on the device again.
    return (
        <BannerFull
            title={<Translation id="referAFriend.errors.updateFailed.title" />}
            description={
                <Translation
                    id={
                        isDeviceConnected
                            ? 'referAFriend.errors.keyMissing.confirmOnDevice'
                            : 'referAFriend.errors.keyMissing.connectDevice'
                    }
                    values={{ deviceName }}
                />
            }
            primaryButtonLabel={
                <Translation
                    id={
                        isDeviceConnected
                            ? 'referAFriend.buttons.loadRewards'
                            : 'referAFriend.buttons.connect'
                    }
                />
            }
            onPressPrimaryButton={loadRewards}
            intent="warning"
        />
    );
};
