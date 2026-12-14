import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type DeviceRootState, selectIsDeviceConnected } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { DeviceConnectionGuardScreen } from '@suite-native/device-authorization';

type EarnDeviceConnectionGuardProps = {
    deviceKey: DeviceKey | undefined;
    children: ReactNode;
};

export const EarnDeviceConnectionGuard = ({
    deviceKey,
    children,
}: EarnDeviceConnectionGuardProps) => {
    const navigation = useNavigation();

    const isDeviceConnected = useSelector((state: DeviceRootState) =>
        selectIsDeviceConnected(state, deviceKey),
    );

    if (!isDeviceConnected) {
        return <DeviceConnectionGuardScreen onCancel={navigation.goBack} />;
    }

    return children;
};
