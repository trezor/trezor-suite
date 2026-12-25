import { useSelector } from 'react-redux';

import { connectPopupFinishCallThunk, selectConnectPopupCall } from '@suite-common/connect-popup';
import { useOnNavigationRemove } from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

/**
 * Answers the caller of a failed call when the popup screen is left without the Close button: with
 * back, a swipe or the reset to Home after the device disconnects.
 */
export const useFinishFailedCallOnRemove = () => {
    const { dispatch } = useServices(injectDispatch);
    const popupCall = useSelector(selectConnectPopupCall);

    useOnNavigationRemove({
        // Close has already moved the call on when it leaves the screen, so it is answered once.
        isEnabled: popupCall?.state === 'call-error' || popupCall?.state === 'error',
        onRemoveAttempt: () => {
            dispatch(connectPopupFinishCallThunk());
        },
    });
};
