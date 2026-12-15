import { useCallback } from 'react';

import {
    type DeviceRootState,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { isDiscoveryInProgress, selectDiscoveryByDevicePath } from '@suite-common/wallet-core';

import { useSelector } from './useSelector';

export const useDiscovery = () => {
    const device = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectSelectedDeviceKey(state)),
    );
    const discovery = useSelector(state => selectDiscoveryByDevicePath(state, device?.path));

    const calculateProgress = useCallback(() => {
        if (discovery?.status === 'starting') {
            return 1;
        }

        if (discovery?.status === 'progress') {
            return discovery.progress;
        }

        return 0;
    }, [discovery]);

    return {
        device,
        discovery,
        isDiscoveryRunning: isDiscoveryInProgress(discovery),
        calculateProgress,
    };
};
