import { useCallback, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';

import { selectSelectedDevice } from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch, injectGetState } from '@trezor/redux-utils';

import { selectIsConnectionModalOpen } from './deviceSelectors';
import { setConnectionModal, setConnectionMode } from './deviceSlice';
import { useDevice } from './useDevice';
import { type DeviceSessionError, isDeviceConnected, verifyDeviceReady } from './verifyDeviceReady';

type UseDeviceReadyGuardParams = {
    expectedWallet?: string;
    onFailed?: (error: DeviceSessionError) => void;
};

type ResolveConnection = (device: TrezorDevice | undefined) => void;

/**
 * Check to run before an action that signs on the device. It asks for a missing device, waits
 * until it is connected and verifies the wallet session, so the PIN and passphrase prompts finish
 * before the action starts.
 */
export const useDeviceReadyGuard = ({
    onFailed,
    expectedWallet,
}: UseDeviceReadyGuardParams = {}) => {
    const { dispatch, getState } = useServices(injectDispatch, injectGetState);
    const { device } = useDevice();
    const isConnectionModalOpen = useSelector(selectIsConnectionModalOpen);
    const resolveConnectionRef = useRef<ResolveConnection | null>(null);
    const mounted = useRef(false);

    // The connection modal closes when a device connects or when the user dismisses it.
    useEffect(() => {
        if (!isConnectionModalOpen) {
            resolveConnectionRef.current?.(device);
            resolveConnectionRef.current = null;
        }
    }, [isConnectionModalOpen, device]);

    useEffect(() => {
        mounted.current = true;

        return () => {
            mounted.current = false;
            resolveConnectionRef.current?.(undefined);
            resolveConnectionRef.current = null;
        };
    }, []);

    const requestConnection = useCallback(() => {
        if (device?.descriptor?.apiType === 'bluetooth') {
            dispatch(setConnectionMode('bluetooth'));
        }

        dispatch(setConnectionModal(true));

        return new Promise<TrezorDevice | undefined>(resolve => {
            resolveConnectionRef.current?.(undefined);
            resolveConnectionRef.current = resolve;
        });
    }, [device, dispatch]);

    return useCallback(async (): Promise<boolean> => {
        const connectedDevice = isDeviceConnected(device) ? device : await requestConnection();

        if (!mounted.current || !isDeviceConnected(connectedDevice)) {
            return false;
        }

        const readiness = await verifyDeviceReady({
            device: connectedDevice,
            expectedWallet,
            getSelectedDevice: () => selectSelectedDevice(getState()),
        });

        if (!mounted.current) return false;

        if (readiness.status !== 'ready') {
            if (readiness.status === 'failed') {
                onFailed?.(readiness.error);
            }

            return false;
        }

        return true;
    }, [device, requestConnection, expectedWallet, onFailed, getState]);
};
