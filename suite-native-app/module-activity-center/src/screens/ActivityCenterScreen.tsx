import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    notificationsActions,
    selectHasUnseenTransactionNotifications,
} from '@suite-common/toast-notifications';
import { NotificationDot } from '@suite-native/activity-center';
import { Box, type SubTabItem, SubTabs, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { DynamicScreenHeader, Screen } from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { ActivityCenterTabContent } from '../components/ActivityCenterTabContent';

type ActivityCenterTab = 'notifications' | 'system' | 'releaseNotes';

export const ActivityCenterScreen = () => {
    const { dispatch } = useServices(injectDispatch);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const hasUnseenNotifications = useSelector(selectHasUnseenTransactionNotifications);
    const [activeTab, setActiveTab] = useState<ActivityCenterTab>('notifications');

    useEffect(
        () => () => {
            // Mark all the notifications as seen on leaving the activity center.
            dispatch(notificationsActions.resetUnseen());
        },
        [dispatch],
    );

    const tabs: SubTabItem<ActivityCenterTab>[] = [
        {
            value: 'notifications',
            label: <Translation id="moduleActivityCenter.tabs.notifications" />,
            accessory: hasUnseenNotifications ? <NotificationDot /> : undefined,
        },
        {
            value: 'releaseNotes',
            label: <Translation id="moduleActivityCenter.tabs.releaseNotes" />,
        },
    ];

    return (
        <Screen
            header={
                <DynamicScreenHeader
                    title={<Translation id="moduleActivityCenter.title" />}
                    marginBottom="sp16"
                />
            }
        >
            {/* 0.6 → apx. centered to whole screen, similar in SearchNoResults. It's a crude solution, we could maybe unify it somehow. */}
            <VStack spacing="sp16" flex={0.6}>
                <Box>
                    <SubTabs items={tabs} value={activeTab} onChange={setActiveTab} />
                </Box>
                <Box flex={1} justifyContent="center">
                    <ActivityCenterTabContent activeTab={activeTab} deviceKey={selectedDeviceKey} />
                </Box>
            </VStack>
        </Screen>
    );
};
