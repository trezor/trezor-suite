import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';
import { atom, useAtomValue, useSetAtom } from 'jotai';

import {
    type DeviceRootState,
    selectDeviceId,
    selectDeviceUpdateFirmwareVersion,
} from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { AnimatedBannerFull } from '@suite-native/atoms';
import { Translation, useTranslate } from '@suite-native/intl';
import {
    DeviceSettingsStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';

type CloseStateItem = {
    deviceId: string;
    version: string;
};
const closeStateAtom = atom<CloseStateItem[]>([]);

type FirmwareUpdateAlertProps = {
    deviceKey: DeviceKey | undefined;
};

export const FirmwareUpdateAlert = ({ deviceKey }: FirmwareUpdateAlertProps) => {
    const { translate } = useTranslate();
    const updateFirmwareVersion = useSelector((state: DeviceRootState) =>
        selectDeviceUpdateFirmwareVersion(state, deviceKey),
    );
    const deviceId = useSelector((state: DeviceRootState) => selectDeviceId(state, deviceKey));
    const navigation =
        useNavigation<StackNavigationProps<RootStackParamList, RootStackRoutes.AppTabs>>();
    const setCloseState = useSetAtom(closeStateAtom);

    const isClosedAtom = useMemo(
        () =>
            atom(get =>
                get(closeStateAtom).some(
                    item => item.deviceId === deviceId && item.version === updateFirmwareVersion,
                ),
            ),
        [deviceId, updateFirmwareVersion],
    );

    const isClosed = useAtomValue(isClosedAtom);

    const handleUpdateFirmware = () => {
        navigation.navigate(RootStackRoutes.DeviceSettingsStack, {
            screen: DeviceSettingsStackRoutes.DeviceFirmware,
            params: { closeActionType: 'close' },
        });
    };

    const handleClose = () => {
        if (!deviceId || !updateFirmwareVersion) return;

        setCloseState(prev => [...prev, { deviceId, version: updateFirmwareVersion }]);
    };

    if (isClosed) {
        return null;
    }

    return (
        <AnimatedBannerFull
            title={<Translation id="moduleHome.firmwareUpdateAlert.title" />}
            description={
                <Translation
                    id="moduleHome.firmwareUpdateAlert.version"
                    values={{ version: updateFirmwareVersion }}
                />
            }
            intent="info"
            secondaryButtonLabel={translate('moduleHome.firmwareUpdateAlert.button.close')}
            onPressSecondaryButton={handleClose}
            primaryButtonLabel={translate('moduleHome.firmwareUpdateAlert.button.update')}
            onPressPrimaryButton={handleUpdateFirmware}
        />
    );
};
