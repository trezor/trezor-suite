import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectDeviceKeyByStaticSessionId,
    selectDevicePath,
} from '@suite-common/device';
import { selectSendFormReviewButtonRequestsCount } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';

// The steps follow the button requests of the device of the reviewed account, which signs.
export const useYieldReviewActiveStep = ({
    symbol,
    deviceState,
}: Pick<Account, 'symbol' | 'deviceState'>) => {
    const buttonRequestsCount = useSelector((state: DeviceRootState) =>
        selectSendFormReviewButtonRequestsCount(
            state,
            selectDevicePath(state, selectDeviceKeyByStaticSessionId(state, deviceState)),
            symbol,
        ),
    );

    return Math.max(buttonRequestsCount - 1, 0);
};
