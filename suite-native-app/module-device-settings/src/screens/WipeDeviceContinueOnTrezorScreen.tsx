import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { Box } from '@suite-native/atoms';
import {
    ContinueOnTrezorScreenContent,
    type NativeDeviceRootState,
    selectShouldFactoryResetBeVisible,
} from '@suite-native/device';
import { Screen, ScreenHeader, useInterceptNativeNavigation } from '@suite-native/navigation';
import TrezorConnect from '@trezor/connect';

export const WipeDeviceContinueOnTrezorScreen = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const shouldFactoryResetBeVisible = useSelector((state: NativeDeviceRootState) =>
        selectShouldFactoryResetBeVisible(state, selectedDeviceKey),
    );
    const device = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );

    const closeAction = useCallback(() => {
        TrezorConnect.cancel();
    }, []);

    useInterceptNativeNavigation({ onPress: closeAction });

    if (!device) {
        return null;
    }

    return (
        // In bootloader mode, TrezorConnect.cancel() won't do anything, so we don't want to display header with close action.
        <Screen
            header={
                !shouldFactoryResetBeVisible && (
                    <ScreenHeader closeAction={closeAction} closeActionType="close" />
                )
            }
            hasBottomInset={false}
            isScrollable={false}
        >
            <Box marginTop="sp8" flex={1}>
                <ContinueOnTrezorScreenContent />
            </Box>
        </Screen>
    );
};
