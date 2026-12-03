import { useSelector } from 'react-redux';

import { selectNetworksBySupport } from '@suite/discovery';
import { selectSelectedDevice } from '@suite-common/device';
import { DeviceModelInternal, hasBitcoinOnlyFirmware } from '@trezor/device-utils';

export const useNetworkSupport = () => {
    const device = useSelector(selectSelectedDevice);
    const networksBySupport = useSelector(selectNetworksBySupport);

    const showUnsupportedCoins =
        device?.features?.internal_model === DeviceModelInternal.T1B1 &&
        !hasBitcoinOnlyFirmware(device);

    return { ...networksBySupport, showUnsupportedCoins };
};
