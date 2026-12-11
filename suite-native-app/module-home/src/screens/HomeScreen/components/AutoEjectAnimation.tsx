import React from 'react';
import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectIsDeviceApiTypeBluetooth,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { LottieAnimation } from '@suite-native/atoms';

import autoEjectCableLottie from '../../../assets/auto-eject-cable-lottie.json';
import autoEjectWirelessLottie from '../../../assets/auto-eject-wireless-lottie.json';

export const AutoEjectAnimation = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isDeviceApiTypeBluetooth = useSelector((state: DeviceRootState) =>
        selectIsDeviceApiTypeBluetooth(state, selectedDeviceKey),
    );

    return (
        <LottieAnimation
            source={isDeviceApiTypeBluetooth ? autoEjectWirelessLottie : autoEjectCableLottie}
        />
    );
};
