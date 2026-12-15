import { useSelector } from 'react-redux';

import { type DeviceKey } from '@suite-common/suite-types';
import { getSeenAndUnseenNotifications } from '@suite-common/toast-notifications';
import { selectNonPhishingTransactionNotifications } from '@suite-common/wallet-core';

import { ActivityCenterEmptyState } from './ActivityCenterEmptyState';
import { NotificationList } from './NotificationList';

type NotificationsTabContentProps = {
    deviceKey: DeviceKey | undefined;
};

export const NotificationsTabContent = ({ deviceKey }: NotificationsTabContentProps) => {
    const txNotifications = useSelector(
        (state: Parameters<typeof selectNonPhishingTransactionNotifications>[0]) =>
            selectNonPhishingTransactionNotifications(state, deviceKey),
    );
    const { seenNotifications, unseenNotifications } =
        getSeenAndUnseenNotifications(txNotifications);

    if (txNotifications.length === 0) {
        return (
            <ActivityCenterEmptyState
                titleId="moduleActivityCenter.notifications.empty.title"
                subtitleId="moduleActivityCenter.notifications.empty.subtitle"
            />
        );
    }

    return (
        <NotificationList
            unseenNotifications={unseenNotifications}
            seenNotifications={seenNotifications}
            deviceKey={deviceKey}
        />
    );
};
