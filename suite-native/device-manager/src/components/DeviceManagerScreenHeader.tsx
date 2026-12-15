import { useSelector } from 'react-redux';

import {
    Feature,
    type MessageSystemRootState,
    selectIsFeatureEnabled,
} from '@suite-common/message-system';
import { type DeviceKey } from '@suite-common/suite-types';
import { selectHasUnseenNonPhishingTransactionNotifications } from '@suite-common/wallet-core';
import { ActivityCenterButton } from '@suite-native/activity-center';
import { HStack, ScreenHeaderWrapper } from '@suite-native/atoms';

import { DeviceManager } from './DeviceManager';

type DeviceManagerScreenHeaderProps = {
    deviceKey: DeviceKey | undefined;
    noBottomPadding?: boolean;
};

export const DeviceManagerScreenHeader = ({
    deviceKey,
    noBottomPadding,
}: DeviceManagerScreenHeaderProps) => {
    const isActivityCenterEnabled = useSelector((state: MessageSystemRootState) =>
        selectIsFeatureEnabled(state, Feature.activityCenter, true),
    );
    const hasUnseenNotifications = useSelector(
        (state: Parameters<typeof selectHasUnseenNonPhishingTransactionNotifications>[0]) =>
            selectHasUnseenNonPhishingTransactionNotifications(state, deviceKey),
    );

    return (
        <ScreenHeaderWrapper noBottomPadding={noBottomPadding}>
            <HStack spacing="sp12">
                <DeviceManager />
                {isActivityCenterEnabled && (
                    <ActivityCenterButton hasUnseenNotifications={hasUnseenNotifications} />
                )}
            </HStack>
        </ScreenHeaderWrapper>
    );
};
