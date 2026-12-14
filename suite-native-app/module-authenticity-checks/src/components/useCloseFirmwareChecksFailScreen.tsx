import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    deviceActions,
    selectDeviceId,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { useNavigationRemoveGuard } from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useCloseDeviceCompromisedScreen } from './useCloseDeviceCompromisedScreen';

/**
 * Closes the Device Compromised screen after a FW check (FW authenticity, device id, invariability) failure
 * and dismisses the FW checks for the selected device.
 */
export const useCloseFirmwareChecksFailScreen = () => {
    const { dispatch } = useServices(injectDispatch);
    // TODO(device-key): Use the device whose firmware check failed, captured when the screen
    // opens; the selection can change while the screen is open and dismiss another device's check.
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceId = useSelector((state: DeviceRootState) =>
        selectDeviceId(state, selectedDeviceKey),
    );
    const { handleClose: closeScreen } = useCloseDeviceCompromisedScreen();

    // Should always be true, but if not, fail-closed by not allowing to dismiss the failed check.
    const canClose = typeof deviceId === 'string' && deviceId.length > 0; // matches `getIsDeviceIdValid`

    // Always blocked – even when `canClose`, it can be done only by explicit CTAs, not by native navigation or automatic triggers.
    useNavigationRemoveGuard();

    const handleClose = () => {
        if (!canClose) return;
        dispatch(deviceActions.dismissFirmwareAuthenticityCheck(deviceId));
        closeScreen();
    };

    return {
        canClose,
        handleClose,
    };
};
