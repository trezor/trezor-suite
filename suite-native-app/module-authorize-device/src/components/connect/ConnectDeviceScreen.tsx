import { type ReactNode, useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useFocusEffect } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectIsDeviceAuthorized,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { ConnectDeviceScreenHeader } from '@suite-native/device-authorization';
import { type CloseActionType, Screen, useNavigateToInitialScreen } from '@suite-native/navigation';
import TrezorConnect, { DEVICE } from '@trezor/connect';

type ConnectDeviceScreenProps = {
    closeActionType?: CloseActionType;
    children: ReactNode;
};

export const ConnectDeviceScreen = ({ closeActionType, children }: ConnectDeviceScreenProps) => {
    const navigateToInitialScreen = useNavigateToInitialScreen();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isDeviceAuthorized = useSelector((state: DeviceRootState) =>
        selectIsDeviceAuthorized(state, selectedDeviceKey),
    );

    const onDeviceConnect = useCallback(() => {
        // By waiting for authorized device (meaning that discovery is already running),
        // we will redirect at appropriate time (could be resolved by connecting screen instead).
        // This is needed because remembered devices are ignored by deviceConnectionMiddleware
        if (isDeviceAuthorized) {
            navigateToInitialScreen();
        }
    }, [isDeviceAuthorized, navigateToInitialScreen]);

    useFocusEffect(
        useCallback(() => {
            TrezorConnect.on(DEVICE.CONNECT, onDeviceConnect);

            return () => TrezorConnect.off(DEVICE.CONNECT, onDeviceConnect);
        }, [onDeviceConnect]),
    );

    return (
        <Screen
            header={
                <ConnectDeviceScreenHeader
                    deviceKey={selectedDeviceKey}
                    closeActionType={closeActionType}
                />
            }
            isScrollable={false}
        >
            {children}
        </Screen>
    );
};
