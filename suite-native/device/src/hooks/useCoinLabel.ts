import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectHasBitcoinOnlyFirmware,
    selectSelectedDeviceKey,
} from '@suite-common/device';

export const useCoinLabel = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isBtcOnly = useSelector((state: DeviceRootState) =>
        selectHasBitcoinOnlyFirmware(state, selectedDeviceKey),
    );

    return isBtcOnly ? 'bitcoin' : 'crypto';
};
