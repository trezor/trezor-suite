import { useCallback } from 'react';

import { notificationsActions } from '@suite-common/toast-notifications';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { getDeviceErrorMessage } from './getDeviceErrorMessage';
import { useDeviceReadyGuard } from './useDeviceReadyGuard';
import { type DeviceSessionError } from './verifyDeviceReady';

export const useDeviceReadyGuardWithToast = (expectedWallet?: string) => {
    const { dispatch } = useServices(injectDispatch);

    const onFailed = useCallback(
        (error: DeviceSessionError) => {
            dispatch(
                notificationsActions.addToast({
                    type: 'sign-tx-error',
                    error: getDeviceErrorMessage(error) ?? error.message,
                }),
            );
        },
        [dispatch],
    );

    return useDeviceReadyGuard({ onFailed, expectedWallet });
};
