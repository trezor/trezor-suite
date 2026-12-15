import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type DeviceRootState, selectIsDeviceInitialized } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { HStack, IconButton, Text, VStack } from '@suite-native/atoms';
import { DeviceImage } from '@suite-native/device';
import { useIsMultiline } from '@suite-native/helpers';
import {
    type DeviceSettingsStackParamList,
    DeviceSettingsStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { type DeviceModelInternal } from '@trezor/device-utils';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

type DeviceInfoProps = {
    deviceKey: DeviceKey | undefined;
    deviceModel: DeviceModelInternal;
    deviceName: string;
};

type NavigationProp = StackNavigationProps<
    DeviceSettingsStackParamList,
    DeviceSettingsStackRoutes.DeviceSettings
>;

const textStyle = prepareNativeStyle(_utils => ({
    lineHeight: undefined, // Reset line height to default, without this the text cannot align properly
    maxWidth: '90%',
}));

export const DeviceInfo = ({ deviceKey, deviceModel, deviceName }: DeviceInfoProps) => {
    const isDiscoveryRunning = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, deviceKey),
    );
    const navigation = useNavigation<NavigationProp>();
    const { applyStyle } = useNativeStyles();
    const { onTextLayout, isMultiline } = useIsMultiline();
    const isDeviceInitialized = useSelector((state: DeviceRootState) =>
        selectIsDeviceInitialized(state, deviceKey),
    );

    const navigateToDeviceNameStack = () => {
        navigation.navigate(DeviceSettingsStackRoutes.DeviceNameStack);
    };

    const name = isMultiline ? deviceName.replace(' ', '\n') : deviceName;

    return (
        <VStack marginTop="sp24" spacing="sp24" alignItems="center">
            <DeviceImage deviceModel={deviceModel} />
            <HStack alignItems="center" spacing="sp12">
                <Text style={applyStyle(textStyle)} variant="headline-md" onLayout={onTextLayout}>
                    {name}
                </Text>
                {isDeviceInitialized && (
                    <IconButton
                        onPress={navigateToDeviceNameStack}
                        isLoading={isDiscoveryRunning}
                        testID="@device-name/change-button"
                        iconName="pencilSimpleLine"
                        intent="neutral"
                        priority="secondary"
                    />
                )}
            </HStack>
        </VStack>
    );
};
