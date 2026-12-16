import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { selectSelectedDevice } from '@suite-common/device';
import { isDeviceAuthenticityValid } from '@suite-common/device-authenticity';
import { redactAuthenticityResult } from '@suite-common/logger';
import {
    Feature,
    type MessageSystemRootState,
    selectIsFeatureDisabled,
} from '@suite-common/message-system';
import {
    type PersistentDeviceDataRootState,
    persistentDeviceDataActions,
    selectPersistentDeviceDataById,
} from '@suite-common/persistent-device-data';
import { type StoredAuthenticateDeviceResult } from '@suite-common/suite-types';
import {
    type DeviceAuthenticityCheckResult,
    events,
    injectNativeAnalytics,
} from '@suite-native/analytics';
import { requestPrioritizedDeviceAccess } from '@suite-native/device-mutex';
import { FeatureFlag, useFeatureFlag } from '@suite-native/feature-flags';
import { useTranslate } from '@suite-native/intl';
import { captureSentryException, withSentryScope } from '@suite-native/sentry';
import { useToast } from '@suite-native/toasts';
import TrezorConnect, { type AuthenticateDeviceResult, type Response } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { isArrayMember } from '@trezor/utils';

type RawResult = Awaited<Response<AuthenticateDeviceResult>>;

type CheckDeviceAuthenticityParams = {
    handleSuccess: () => void;
    handleFailure: () => void;
};

export const useDeviceAuthenticityCheck = () => {
    const navigation = useNavigation();
    const { translate } = useTranslate();
    const { showToast } = useToast();
    const allowDebugKeys = useFeatureFlag(FeatureFlag.IsDebugKeysAllowed);
    const isOptigaRemotelyDisabled = useSelector((state: MessageSystemRootState) =>
        selectIsFeatureDisabled(state, Feature.deviceAuthenticityCheckOptiga),
    );
    const isTropicRemotelyDisabled = useSelector((state: MessageSystemRootState) =>
        selectIsFeatureDisabled(state, Feature.deviceAuthenticityCheckTropic),
    );
    const isMCURemotelyDisabled = useSelector((state: MessageSystemRootState) =>
        selectIsFeatureDisabled(state, Feature.deviceAuthenticityCheckMCU),
    );
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);
    const device = useSelector(selectSelectedDevice);
    // The model persisted on the first connection of this device id is the one that DAC verifies.
    const expectedDeviceModel = useSelector(
        (state: PersistentDeviceDataRootState) =>
            selectPersistentDeviceDataById(state, device?.id)?.internal_model,
    );
    const isDeviceBootloaderUnlocked = !!device && !device?.features?.bootloader_locked;
    const reportCheckResult = useCallback(
        (
            result: DeviceAuthenticityCheckResult,
            error?: string,
            payload?: StoredAuthenticateDeviceResult,
        ) => {
            analytics.report({
                type: events.deviceSettingsAuthenticityCheckEvent.name,
                payload: { result },
            });
            if (isArrayMember(result, ['compromised', 'failed'])) {
                const sentryLevelMap = { compromised: 'fatal', failed: 'error' } as const;
                const sentryLevel = sentryLevelMap[result];

                withSentryScope(scope => {
                    scope.setLevel(sentryLevel);
                    scope.setTag('deviceAuthenticityResult', result);
                    scope.setTag('deviceAuthenticityError', error);
                    if (payload) {
                        scope.setExtra('errorDetails', redactAuthenticityResult(payload));
                    }
                    const exceptionForSentry = new Error(`Device authenticity ${result}!`);
                    exceptionForSentry.name = 'reportCheckFail'; // Custom issue title
                    captureSentryException(exceptionForSentry, scope);
                });
            }
        },
        [analytics],
    );

    const createStoredResult = useCallback(
        (result: RawResult): StoredAuthenticateDeviceResult => {
            // Error from the TrezorConnect call itself. It is considered as valid: false if the cause was bootloader unlocked.
            // Otherwise it may be cancel on device (must not be considered device compromised), or a transport error, etc.
            if (!result.success) {
                return isDeviceBootloaderUnlocked
                    ? { valid: false, error: result.error.message }
                    : undefined;
            }

            const isOverallValid = isDeviceAuthenticityValid({
                result: result.payload,
                isOptigaRemotelyDisabled,
                isTropicRemotelyDisabled,
                isMCURemotelyDisabled,
            });

            return { valid: isOverallValid, ...result.payload };
        },
        [
            isDeviceBootloaderUnlocked,
            isOptigaRemotelyDisabled,
            isTropicRemotelyDisabled,
            isMCURemotelyDisabled,
        ],
    );

    const handleDeviceAccessError = useCallback(
        (error: string) => {
            showToast({
                intent: 'critical',
                message: translate('moduleDeviceSettings.authenticity.toast.failed', { error }),
            });
            reportCheckResult('failed', error);
        },
        [reportCheckResult, showToast, translate],
    );

    const goBackIfPossible = useCallback(() => {
        // The check may run on a screen with no previous route (e.g. the first screen of the root stack)
        if (navigation.canGoBack()) {
            navigation.goBack();
        }
    }, [navigation]);

    const handleError = useCallback(
        (error: string, errorCode?: string) => {
            if (isDeviceBootloaderUnlocked) {
                // Error code is Failure_ProcessError, but  Not all Failure_ProcessError codes mean the bootloader is unlocked,
                // so this custom condition prevents false positives for that case.
                showToast({
                    intent: 'critical',
                    message: translate('moduleDeviceSettings.authenticity.toast.error', {
                        error,
                    }),
                });
                // Unlocked bootloader is reported as compromised (valid === false) from the checkDeviceAuthenticity

                return;
            }

            switch (errorCode) {
                case 'Failure_ActionCancelled':
                case 'Failure_PinCancelled': // PIN entry cancelled on T3T1
                    goBackIfPossible();
                    showToast({
                        intent: 'info',
                        message: translate('moduleDeviceSettings.authenticity.toast.canceled'),
                    });
                    reportCheckResult('cancelled');
                    break;
                default:
                    goBackIfPossible();
                    showToast({
                        intent: 'critical',
                        message: translate('moduleDeviceSettings.authenticity.toast.error', {
                            error,
                        }),
                    });
                    reportCheckResult('failed', error);
            }
        },
        [goBackIfPossible, isDeviceBootloaderUnlocked, reportCheckResult, showToast, translate],
    );

    const checkDeviceAuthenticity = useCallback(
        async ({ handleSuccess, handleFailure }: CheckDeviceAuthenticityParams) => {
            if (!device) {
                handleDeviceAccessError('Device is not connected');

                return;
            }

            // Without it, nothing is stored, so the model stays unverified.
            if (expectedDeviceModel === undefined) {
                handleDeviceAccessError('Missing device data');

                return;
            }

            // Clear previous result
            dispatch(
                persistentDeviceDataActions.setDeviceAuthenticityResult({
                    deviceId: device.id,
                    result: undefined,
                }),
            );

            const deviceAccessResponse = await requestPrioritizedDeviceAccess(() =>
                TrezorConnect.authenticateDevice({
                    device: {
                        path: device.path,
                    },
                    expectedDeviceModel,
                    allowDebugKeys,
                }),
            );

            if (!deviceAccessResponse.success) {
                handleDeviceAccessError(deviceAccessResponse.error);

                return;
            }

            const result = deviceAccessResponse.payload;

            if (!result.success) {
                const { message, code } = result.error;
                handleError(message, code);
            }

            const storedResult: StoredAuthenticateDeviceResult = createStoredResult(result);

            dispatch(
                persistentDeviceDataActions.setDeviceAuthenticityResult({
                    deviceId: device.id,
                    result: storedResult,
                }),
            );

            if (storedResult?.valid === false) {
                handleFailure();
                if ('overallError' in storedResult && storedResult.overallError) {
                    reportCheckResult('compromised', storedResult.overallError, storedResult);
                }
                if ('optigaResult' in storedResult && storedResult.optigaResult.error) {
                    reportCheckResult('compromised', storedResult.optigaResult.error, storedResult);
                }
                if ('tropicResult' in storedResult && storedResult.tropicResult?.error) {
                    reportCheckResult('compromised', storedResult.tropicResult.error, storedResult);
                }
                if ('mcuResult' in storedResult && storedResult.mcuResult?.error) {
                    reportCheckResult('compromised', storedResult.mcuResult.error, storedResult);
                }
            } else if (result.success) {
                handleSuccess();
                reportCheckResult('successful');
            }
        },
        [
            allowDebugKeys,
            device,
            expectedDeviceModel,
            dispatch,
            createStoredResult,
            handleDeviceAccessError,
            handleError,
            reportCheckResult,
        ],
    );

    return {
        checkDeviceAuthenticity,
    };
};
