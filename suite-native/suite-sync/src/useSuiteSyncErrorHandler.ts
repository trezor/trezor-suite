import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectIsDeviceConnected,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { type SuiteSyncUpdateError } from '@suite-common/suite-sync-storage';
import { type EnsureWalletSuiteSyncOnErrors } from '@suite-common/suite-sync-types';
import { useTranslate } from '@suite-native/intl';
import { useToast } from '@suite-native/toasts';
import { exhaustive } from '@trezor/type-utils';

import { suiteSyncErrorMessageMap } from './suiteSyncErrorMessages';

export const useSuiteSyncErrorHandler = () => {
    const { showToast } = useToast();
    const { translate } = useTranslate();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isDeviceConnected = useSelector((state: DeviceRootState) =>
        selectIsDeviceConnected(state, selectedDeviceKey),
    );

    const handleSuiteSyncError = (error: EnsureWalletSuiteSyncOnErrors | SuiteSyncUpdateError) => {
        const { type } = error;
        switch (type) {
            case 'SuiteSyncUnavailableOnDeviceError':
            case 'SuiteSyncFirmwareUpgradeNeededDeviceErrorType':
            case 'DeviceCancelled':
            case 'SuiteSyncUpdateError':
            case 'QuotaManagerCommunicationFailed':
            case 'LazyLoadingError':
                showToast({
                    intent: 'critical',
                    icon: 'warning',
                    message: translate(suiteSyncErrorMessageMap[type]),
                });

                return;
            case 'DeviceError':
                // Don't show an error when the device is disconnected — Suite Sync is still
                // enabled and will fetch keys the next time the device connects.
                if (isDeviceConnected) {
                    showToast({
                        intent: 'critical',
                        icon: 'warning',
                        message: translate(suiteSyncErrorMessageMap[type]),
                    });
                }

                return;
            case 'DeviceNotConnectedError':
                // A disconnected device is an expected condition — Suite Sync stays enabled
                // and will fetch keys the next time the device connects, so we stay silent.
                return;
            case 'WriteModeRequiredForAllocation':
                // Do nothing, this is expected control flow error when we want allocate on-demand.
                return;
            default:
                return exhaustive(type);
        }
    };

    return { handleSuiteSyncError };
};
