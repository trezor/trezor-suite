import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useFocusEffect, useNavigation } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectDevicePath,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { useAlert } from '@suite-native/alerts';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { requestPrioritizedDeviceAccess } from '@suite-native/device-mutex';
import { Translation, type TxKeyPath } from '@suite-native/intl';
import { type PinActionType } from '@suite-native/navigation';
import { useToast } from '@suite-native/toasts';
import TrezorConnect from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';

import { useDeviceConnectionGuard } from './useDeviceConnectionGuard';

type ActionConfig = {
    remove: boolean | undefined;
    successMessageKey: TxKeyPath;
    canceledMessageKey: TxKeyPath;
};

const actionConfigMap = {
    enable: {
        remove: false,
        successMessageKey: 'moduleDeviceSettings.pinProtection.actions.enable.success',
        canceledMessageKey: 'moduleDeviceSettings.pinProtection.actions.enable.canceled',
    },
    change: {
        remove: undefined,
        successMessageKey: 'moduleDeviceSettings.pinProtection.actions.change.success',
        canceledMessageKey: 'moduleDeviceSettings.pinProtection.actions.change.canceled',
    },
    disable: {
        remove: true,
        successMessageKey: 'moduleDeviceSettings.pinProtection.actions.disable.success',
        canceledMessageKey: 'moduleDeviceSettings.pinProtection.actions.disable.canceled',
    },
} as const satisfies Record<PinActionType, ActionConfig>;

type PinActionProps = {
    type: PinActionType;
    onSuccess: () => void;
    onError?: (titleKey: TxKeyPath, tryAgainAction: () => void) => void;
};

export const usePinAction = ({ type, onSuccess, onError }: PinActionProps) => {
    const { isDeviceConnectionGuardVisible } = useDeviceConnectionGuard();

    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    // TODO(device-key): Use the device the PIN flow started with. The selection can change before
    // the focus effect or a retry calls changePin.
    const devicePath = useSelector((state: DeviceRootState) =>
        selectDevicePath(state, selectedDeviceKey),
    );
    const navigation = useNavigation();
    const { showToast } = useToast();
    const { showAlert } = useAlert();
    const { analytics } = useServices(injectNativeAnalytics);
    const showSuccess = useCallback(
        (messageKey: TxKeyPath) => {
            showToast({
                icon: 'check',
                intent: 'brand',
                message: <Translation id={messageKey} />,
            });
        },
        [showToast],
    );

    const showErrorFallback = useCallback(
        (titleKey: TxKeyPath, tryAgainAction: () => void) => {
            showAlert({
                title: <Translation id={titleKey} />,
                primaryButtonTitle: <Translation id="generic.buttons.tryAgain" />,
                primaryButtonColorProps: { intent: 'critical', priority: 'primary' },
                secondaryButtonTitle: <Translation id="generic.buttons.close" />,
                secondaryButtonColorProps: { intent: 'critical', priority: 'secondary' },
                onPressPrimaryButton: tryAgainAction,
                onPressSecondaryButton: () => {
                    navigation.goBack();
                },
            });
        },
        [showAlert, navigation],
    );

    const handleError = onError ?? showErrorFallback;

    const handlePinAction = useCallback(async () => {
        analytics.report({
            type: events.deviceSettingsPinProtectionChangeEvent.name,
            payload: { action: type },
        });

        const { remove, successMessageKey, canceledMessageKey } = actionConfigMap[type];

        const result = await requestPrioritizedDeviceAccess(() =>
            TrezorConnect.changePin({
                device: {
                    path: devicePath,
                },
                remove,
            }),
        );

        if (!result.success) {
            return;
        }

        const unwrappedResult = result.payload;
        if (unwrappedResult.success) {
            showSuccess(successMessageKey);
            onSuccess();
        } else {
            const errorCode = unwrappedResult.error.code;
            if (
                errorCode === 'Failure_ActionCancelled' ||
                errorCode === 'Failure_PinCancelled' ||
                errorCode === 'Method_Interrupted'
            ) {
                // false positive by the eslint rule (it's a normal recursion pattern)
                // eslint-disable-next-line react-hooks/immutability
                handleError(canceledMessageKey, handlePinAction);
            } else if (errorCode === 'Failure_PinInvalid') {
                handleError(
                    'moduleDeviceSettings.pinProtection.errors.pinInvalid',
                    handlePinAction,
                );
            } else if (errorCode === 'Failure_PinMismatch') {
                handleError(
                    'moduleDeviceSettings.pinProtection.errors.pinMismatch',
                    handlePinAction,
                );
            } else {
                navigation.goBack();
            }
        }
    }, [analytics, type, devicePath, showSuccess, onSuccess, handleError, navigation]);

    useFocusEffect(
        useCallback(() => {
            if (!isDeviceConnectionGuardVisible) handlePinAction();

            // handlePinAction is excluded as it depends on device path that could unintentionally trigger the useEffect
            // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [isDeviceConnectionGuardVisible]),
    );
};
