import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectDevicePath,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { selectSendFormReviewButtonRequestsCount } from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';

export const useYieldReviewActiveStep = (networkSymbol: NetworkSymbol) => {
    // TODO(device-key): Count the button requests of the device of the reviewed account (callers
    // have `account`); the selected device need not be the one that signs.
    const buttonRequestsCount = useSelector((state: DeviceRootState) =>
        selectSendFormReviewButtonRequestsCount(
            state,
            selectDevicePath(state, selectSelectedDeviceKey(state)),
            networkSymbol,
        ),
    );

    return Math.max(buttonRequestsCount - 1, 0);
};
