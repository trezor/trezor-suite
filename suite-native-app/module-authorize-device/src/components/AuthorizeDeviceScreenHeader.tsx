import { useCallback } from 'react';

import {
    ScreenHeader,
    useInterceptNativeNavigation,
    useNavigateToInitialScreen,
} from '@suite-native/navigation';
import TrezorConnect from '@trezor/connect';

export const AuthorizeDeviceScreenHeader = () => {
    const navigateToInitialScreen = useNavigateToInitialScreen();

    const handleCancel = useCallback(() => {
        TrezorConnect.cancel();
        navigateToInitialScreen();
    }, [navigateToInitialScreen]);

    useInterceptNativeNavigation({ onPress: handleCancel });

    return (
        <ScreenHeader
            closeActionType="close"
            closeAction={handleCancel}
            closeActionTestID="@passphrase/closeButton"
        />
    );
};
