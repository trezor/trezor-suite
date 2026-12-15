import { View } from 'react-native';

import { type DeviceKey } from '@suite-common/suite-types';
import { HStack, Text, VStack } from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { useIsFwRevisionCheckOfflineError } from './useIsFwRevisionCheckOfflineError';
import { useIsOfflineBannerVisible } from './useIsOfflineBannerVisible';

const containerStyle = prepareNativeStyle(utils => ({
    backgroundColor: utils.colors.elementFillWarningBold,
}));

const contentStyle = prepareNativeStyle<{ topSafeAreaInset: number }>(
    (utils, { topSafeAreaInset }) => ({
        marginTop: topSafeAreaInset,
        paddingTop: utils.spacings.sp8,
        paddingBottom: utils.spacings.sp16,
        paddingHorizontal: utils.spacings.sp16,
    }),
);

type OfflineBannerProps = { deviceKey: DeviceKey | undefined; topSafeAreaInset: number };

export const OfflineBanner = ({ deviceKey, topSafeAreaInset }: OfflineBannerProps) => {
    const { applyStyle } = useNativeStyles();

    const isOfflineBannerVisible = useIsOfflineBannerVisible(deviceKey);
    const isFwRevisionCheckOfflineError = useIsFwRevisionCheckOfflineError(deviceKey);

    if (!isOfflineBannerVisible) {
        return null;
    }

    return (
        <View style={applyStyle(containerStyle)}>
            <VStack
                spacing="sp2"
                alignItems="center"
                style={applyStyle(contentStyle, { topSafeAreaInset })}
            >
                <HStack alignItems="center">
                    <Icon name="wifiSlash" size="mediumLarge" />
                    <Text variant="body-md-strong">
                        <Translation id="generic.banners.offline.title" />
                    </Text>
                </HStack>
                {isFwRevisionCheckOfflineError && (
                    <Text textAlign="center">
                        <Translation id="generic.banners.offline.fwRevisionCheckOfflineError" />
                    </Text>
                )}
            </VStack>
        </View>
    );
};
