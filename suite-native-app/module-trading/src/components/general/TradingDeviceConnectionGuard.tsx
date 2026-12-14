import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { type DeviceRootState, selectIsDeviceConnected } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { DeviceConnectionGuardScreen } from '@suite-native/device-authorization';

import { useCloseTradingFlow } from '../../hooks/general/useCloseTradingFlow';

export type TradingDeviceConnectionGuardProps = {
    /** The device the trading flow started with, which the guarded screens trade with. */
    deviceKey: DeviceKey | undefined;
    children: ReactNode;
};

export const TradingDeviceConnectionGuard = ({
    deviceKey,
    children,
}: TradingDeviceConnectionGuardProps) => {
    const closeTradingFlow = useCloseTradingFlow();

    const isDeviceConnected = useSelector((state: DeviceRootState) =>
        selectIsDeviceConnected(state, deviceKey),
    );

    if (!isDeviceConnected) {
        return <DeviceConnectionGuardScreen onCancel={closeTradingFlow} />;
    }

    return children;
};
