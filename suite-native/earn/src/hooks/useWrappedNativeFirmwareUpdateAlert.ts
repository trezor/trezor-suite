import { useSelector } from 'react-redux';

import { type DeviceRootState } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { selectIsWrappedNativeFlowSupported } from '@suite-common/wallet-core';
import { useTranslate } from '@suite-native/intl';

import { useFirmwareUpdateAlert } from './useFirmwareUpdateAlert';

export const useWrappedNativeFirmwareUpdateAlert = (deviceKey: DeviceKey | undefined) => {
    const { translate } = useTranslate();
    const isFirmwareSupported = useSelector((state: DeviceRootState) =>
        selectIsWrappedNativeFlowSupported(state, deviceKey),
    );
    const showFirmwareUpdateAlert = useFirmwareUpdateAlert(
        translate('earn.wrappedNativeToken.featureName'),
        deviceKey,
    );

    return { isFirmwareSupported, showFirmwareUpdateAlert };
};
