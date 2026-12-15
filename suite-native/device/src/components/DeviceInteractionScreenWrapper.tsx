import { type ReactNode, useCallback } from 'react';
import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { Screen, ScreenHeader } from '@suite-native/navigation';
import TrezorConnect from '@trezor/connect';

type DeviceInteractionScreenWrapperProps = {
    children: ReactNode;
};

export const DeviceInteractionScreenWrapper = ({
    children,
}: DeviceInteractionScreenWrapperProps) => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const device = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );

    const closeAction = useCallback(() => {
        TrezorConnect.cancel();
    }, []);

    if (!device) {
        return null;
    }

    return (
        <Screen
            header={<ScreenHeader closeActionType="close" closeAction={closeAction} />}
            hasBottomInset={false}
            isScrollable={false}
        >
            {children}
        </Screen>
    );
};
