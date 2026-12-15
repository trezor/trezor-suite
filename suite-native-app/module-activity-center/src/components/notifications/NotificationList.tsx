import { type DeviceKey } from '@suite-common/suite-types';
import { type TransactionNotification } from '@suite-common/toast-notifications';
import { TokenMetadataProvider } from '@suite-common/token';
import { Box, Card, Text, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { TransactionNotificationItem } from './TransactionNotificationItem';
import { notificationsToTokenMetadataSources } from '../../utils/notificationsToTokenMetadataSources';

type SectionProps = {
    titleId:
        | 'moduleActivityCenter.notifications.sectionNew'
        | 'moduleActivityCenter.notifications.sectionRead';
    notifications: TransactionNotification[];
    seen: boolean;
    deviceKey: DeviceKey | undefined;
};

const cardStyle = prepareNativeStyle(utils => ({
    paddingBottom: utils.spacings.sp4,
    paddingTop: utils.spacings.sp8,
    paddingHorizontal: utils.spacings.sp12,
}));

const NotificationSection = ({ titleId, notifications, seen, deviceKey }: SectionProps) => {
    if (notifications.length === 0) {
        return null;
    }

    return (
        <Box>
            <Text variant="body-md">
                <Translation id={titleId} values={{ count: notifications.length }} />
            </Text>
            {notifications.map((notification, index) => (
                <TransactionNotificationItem
                    key={notification.id}
                    notification={notification}
                    index={index}
                    seen={seen}
                    deviceKey={deviceKey}
                />
            ))}
        </Box>
    );
};

type Props = {
    unseenNotifications: TransactionNotification[];
    seenNotifications: TransactionNotification[];
    deviceKey: DeviceKey | undefined;
};

export const NotificationList = ({ unseenNotifications, seenNotifications, deviceKey }: Props) => {
    const { applyStyle } = useNativeStyles();

    const content = (
        <Card style={applyStyle(cardStyle)}>
            <VStack spacing="sp12">
                <NotificationSection
                    titleId="moduleActivityCenter.notifications.sectionNew"
                    notifications={unseenNotifications}
                    seen={false}
                    deviceKey={deviceKey}
                />
                <NotificationSection
                    titleId="moduleActivityCenter.notifications.sectionRead"
                    notifications={seenNotifications}
                    seen
                    deviceKey={deviceKey}
                />
            </VStack>
        </Card>
    );

    return (
        <TokenMetadataProvider
            sources={notificationsToTokenMetadataSources([
                ...unseenNotifications,
                ...seenNotifications,
            ])}
        >
            {content}
        </TokenMetadataProvider>
    );
};
