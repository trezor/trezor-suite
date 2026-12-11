import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectIsDeviceConnected,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { DeviceConnectionGuardScreen } from '@suite-native/device-authorization';

import { useCloseTradingFlow } from '../../hooks/general/useCloseTradingFlow';

export type TradingDeviceConnectionGuardProps = {
    children: ReactNode;
};

export const TradingDeviceConnectionGuard = ({ children }: TradingDeviceConnectionGuardProps) => {
    const closeTradingFlow = useCloseTradingFlow();

    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isDeviceConnected = useSelector((state: DeviceRootState) =>
        selectIsDeviceConnected(state, selectedDeviceKey),
    );

    if (!isDeviceConnected) {
        return <DeviceConnectionGuardScreen onCancel={closeTradingFlow} />;
    }

    return children;
};
