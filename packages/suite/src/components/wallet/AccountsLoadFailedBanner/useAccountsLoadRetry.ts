import { useDevice } from '@suite/device';
import { startOrRestartDiscoveryThunk } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

/** Loading the failed accounts again. Discovery asks the device for their keys, so it needs the device. */
export const useAccountsLoadRetry = () => {
    const { dispatch } = useServices(injectDispatch);
    const { device, isLocked } = useDevice();

    return {
        isDeviceDisconnected: !device?.connected,
        isRetryLoading: isLocked(true),
        retry: () => dispatch(startOrRestartDiscoveryThunk({ trigger: 'retry' })),
    };
};
