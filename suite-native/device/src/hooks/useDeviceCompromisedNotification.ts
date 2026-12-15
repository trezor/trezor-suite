import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import {
    type RevisionCheckErrorWithNotification,
    getIsRevisionCheckErrorWithNotification,
} from '@suite-common/firmware-authenticity';
import { type DeviceKey } from '@suite-common/suite-types';
import { type TxKeyPath, useTranslate } from '@suite-native/intl';
import { useToast } from '@suite-native/toasts';

import {
    type NativeDeviceRootState,
    selectDeviceFirmwareRevisionCheckErrorIfEnabled,
} from '../selectors';

const revisionCheckNotifications: Record<RevisionCheckErrorWithNotification, TxKeyPath> = {
    'other-error': 'moduleDevice.toasts.firmwareRevisionCheckOtherError',
};

/**
 * Dispatch one-time toast notifications for firmware authenticity check errors.
 * duplicated with packages/suite/src/components/suite/SecurityCheck/useDeviceCompromisedNotification.ts
 * Because suite-native does not use the suite-common/toast-notification
 */
export const useDeviceCompromisedNotification = (deviceKey: DeviceKey | undefined) => {
    const { translate } = useTranslate();
    const { showToast } = useToast();
    const revisionCheckError = useSelector((state: NativeDeviceRootState) =>
        selectDeviceFirmwareRevisionCheckErrorIfEnabled(state, deviceKey),
    );

    useEffect(() => {
        if (revisionCheckError === null) return;
        if (getIsRevisionCheckErrorWithNotification(revisionCheckError)) {
            showToast({
                intent: 'critical',
                message: translate(revisionCheckNotifications[revisionCheckError]),
            });
        }
    }, [showToast, revisionCheckError, translate]);
};
