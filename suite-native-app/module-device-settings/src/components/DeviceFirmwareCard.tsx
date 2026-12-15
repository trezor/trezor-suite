import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectDeviceByKey,
    selectDeviceModel,
    selectFirmwareReleaseConfig,
    selectIsDeviceBackedUp,
    selectIsFirmwareUpgradable,
} from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { type BannerInlineProps } from '@suite-native/atoms';
import { selectIsFirmwareUpdateFeatureEnabled } from '@suite-native/firmware';
import { Translation } from '@suite-native/intl';
import {
    type DeviceSettingsStackParamList,
    DeviceSettingsStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { useToast } from '@suite-native/toasts';
import { getFirmwareVersion } from '@trezor/device-utils';
import { isNotNullOrUndefined } from '@trezor/utils';

import { DeviceSettingsItemCard } from './DeviceSettingsItemCard';

type NavigationProps = StackNavigationProps<
    DeviceSettingsStackParamList,
    DeviceSettingsStackRoutes.DeviceFirmware
>;

type DeviceFirmwareCardProps = {
    deviceKey: DeviceKey | undefined;
};

export const DeviceFirmwareCard = ({ deviceKey }: DeviceFirmwareCardProps) => {
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const deviceModel = useSelector((state: DeviceRootState) =>
        selectDeviceModel(state, deviceKey),
    );
    const deviceReleaseInfo = useSelector((state: DeviceRootState) =>
        selectFirmwareReleaseConfig(state, deviceKey),
    );
    const isDeviceBackedUp = useSelector((state: DeviceRootState) =>
        selectIsDeviceBackedUp(state, deviceKey),
    );
    const isDiscoveryRunning = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, deviceKey),
    );
    const isFirmwareUpgradable = useSelector((state: DeviceRootState) =>
        selectIsFirmwareUpgradable(state, deviceKey),
    );
    const { showToast } = useToast();

    const navigation = useNavigation<NavigationProps>();
    const isFirmwareUpdateEnabled = useSelector(selectIsFirmwareUpdateFeatureEnabled);

    if (!device || !deviceModel) {
        return null;
    }

    const firmwareVersion = getFirmwareVersion(device);

    const handleOnPress = () => {
        if (!isFirmwareUpdateEnabled) {
            showToast({
                intent: 'warning',
                message: <Translation id="firmware.updateNotAvailable" />,
                icon: 'warning',
            });

            return;
        }

        navigation.navigate(DeviceSettingsStackRoutes.DeviceFirmware, {
            closeActionType: 'back',
        });
    };

    const firmwareUpdateProps = ((): BannerInlineProps | undefined => {
        if (!isFirmwareUpdateEnabled || !isDeviceBackedUp) {
            return undefined;
        }

        if (isNotNullOrUndefined(deviceReleaseInfo)) {
            if (isFirmwareUpgradable) {
                return {
                    title: <Translation id="firmware.updateCard.newVersionAvailable" />,
                    intent: 'info',
                    buttonLabel: <Translation id="firmware.firmwareUpdateScreen.updateFirmware" />,
                    onButtonPress: handleOnPress,
                    buttonProps: {
                        isDisabled: isDiscoveryRunning,
                        isLoading: isDiscoveryRunning,
                    },
                } as const;
            }
        }

        return undefined;
    })();

    return (
        <DeviceSettingsItemCard
            deviceKey={deviceKey}
            icon="database"
            title={<Translation id="firmware.title" />}
            alertBoxProps={firmwareUpdateProps}
            subtitle={<Translation id="firmware.version" values={{ firmwareVersion }} />}
            onPress={handleOnPress}
            testID="@device-firmware/redirectToFirmwareUpdateScreen"
        />
    );
};
