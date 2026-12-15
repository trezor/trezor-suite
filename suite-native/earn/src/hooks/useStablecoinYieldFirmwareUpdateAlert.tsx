import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type StablecoinYieldVaultToken,
    type YieldFlowType,
    isYieldSupported,
} from '@suite-common/wallet-core';
import { useTranslate } from '@suite-native/intl';

import { useFirmwareUpdateAlert } from './useFirmwareUpdateAlert';

export const useStablecoinYieldFirmwareUpdateAlert = (deviceKey: DeviceKey | undefined) => {
    const { translate } = useTranslate();
    const selectedDevice = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, deviceKey),
    );
    const showFirmwareUpdateAlert = useFirmwareUpdateAlert(translate('earn.defiYield'), deviceKey);

    const isFirmwareSupported = useCallback(
        (flowType: YieldFlowType, vaultToken?: StablecoinYieldVaultToken) =>
            isYieldSupported(selectedDevice, { flowType, vaultToken }),
        [selectedDevice],
    );

    return {
        isFirmwareSupported,
        showFirmwareUpdateAlert,
    };
};
