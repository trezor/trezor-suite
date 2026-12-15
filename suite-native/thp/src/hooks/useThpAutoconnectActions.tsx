import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { startThpAutoconnectThunk, thpActions } from '@suite-common/thp';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

export const useThpAutoconnectActions = (deviceKey: DeviceKey | undefined) => {
    const { dispatch } = useServices(injectDispatch);

    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));

    const startThpAutoconnect = useCallback(async () => {
        if (!device) return;

        const response = await dispatch(startThpAutoconnectThunk({ device }));

        return response;
    }, [device, dispatch]);

    const ignoreThpAutoconnect = useCallback(() => {
        dispatch(thpActions.finishAutoconnectFlow());
    }, [dispatch]);

    return {
        ignoreThpAutoconnect,
        startThpAutoconnect,
    };
};
