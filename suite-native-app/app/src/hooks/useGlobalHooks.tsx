import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import {
    useReportDeviceCompromised,
    useRetryFwAuthenticityChecks,
} from '@suite-common/firmware-authenticity';
import { useBlockchainConnectionManager } from '@suite-native/blockchain';
import { useBluetoothAdapter } from '@suite-native/bluetooth';
import {
    useDetectDeviceError,
    useDeviceCompromisedNotification,
    useRenderDeviceDangerBanner,
} from '@suite-native/device';
import { useHandleDeviceAuthorization } from '@suite-native/device-authorization';
import { useConnectPopupNavigation } from '@suite-native-app/module-connect-popup';

/**
 * @description This hook is used to initialize all the hooks,
 * that are supposed to be active globally once the app is ready.
 */
export const useGlobalHooks = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const device = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );

    useBlockchainConnectionManager();
    useConnectPopupNavigation();

    useBluetoothAdapter();

    useDetectDeviceError(selectedDeviceKey);
    useHandleDeviceAuthorization();
    useReportDeviceCompromised({ device });
    useRenderDeviceDangerBanner(selectedDeviceKey);
    useDeviceCompromisedNotification(selectedDeviceKey);
    useRetryFwAuthenticityChecks();
};
