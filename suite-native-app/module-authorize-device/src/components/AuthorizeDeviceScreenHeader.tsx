import { useCallback } from 'react';

import { ScreenHeaderWrapper } from '@suite-native/atoms';
import {
    HeaderIconButton,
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
        <ScreenHeaderWrapper>
            <HeaderIconButton
                iconName="x"
                onPress={handleCancel}
                testID="@passphrase/closeButton"
            />
        </ScreenHeaderWrapper>
    );
};
