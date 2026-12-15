import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { getSeenAndUnseenNotifications } from '@suite-common/toast-notifications';
import { selectNonPhishingTransactionNotifications } from '@suite-common/wallet-core';

import { ActivityCenterEmptyState } from './ActivityCenterEmptyState';
import { NotificationList } from './NotificationList';

export const NotificationsTabContent = () => {
    const txNotifications = useSelector(
        (state: Parameters<typeof selectNonPhishingTransactionNotifications>[0]) =>
            selectNonPhishingTransactionNotifications(state, selectSelectedDeviceKey(state)),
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
        />
    );
};
