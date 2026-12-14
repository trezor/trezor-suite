import { useSelector } from 'react-redux';

import { type DeviceRootState, selectHasBitcoinOnlyFirmware } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';

export const useCoinLabel = (deviceKey: DeviceKey | undefined) => {
    const isBtcOnly = useSelector((state: DeviceRootState) =>
        selectHasBitcoinOnlyFirmware(state, deviceKey),
    );

    return isBtcOnly ? 'bitcoin' : 'crypto';
};
