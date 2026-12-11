import { useCallback } from 'react';
import { Platform } from 'react-native';
import { useSelector } from 'react-redux';

import { useAtomValue } from 'jotai';

import {
    type DeviceRootState,
    selectDeviceModel,
    selectIsDeviceBackupRequired,
    selectIsDeviceProtectedByPin,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { useServices } from '@trezor/dependency-injection';

import { onboardingAnalyticsAtom } from '../../atoms';

export const useReportOnboardingSuccessAnalytics = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceModel = useSelector((state: DeviceRootState) =>
        selectDeviceModel(state, selectedDeviceKey),
    );
    const isDeviceBackupRequired = useSelector((state: DeviceRootState) =>
        selectIsDeviceBackupRequired(state, selectedDeviceKey),
    );
    const isDeviceProtectedByPin = useSelector((state: DeviceRootState) =>
        selectIsDeviceProtectedByPin(state, selectedDeviceKey),
    );
    const onboardingAnalytics = useAtomValue(onboardingAnalyticsAtom);
    const { analytics } = useServices(injectNativeAnalytics);

    return useCallback(() => {
        analytics.report({
            type: events.deviceSetupCompletedEvent.name,
            payload: {
                deviceModel,
                osName: Platform.OS,
                wasBackupSkipped: isDeviceBackupRequired,
                wasPinSkipped: !isDeviceProtectedByPin,
                duration: onboardingAnalytics.startTimestamp
                    ? Date.now() - onboardingAnalytics.startTimestamp
                    : undefined,
                seed: onboardingAnalytics.seed,
                firmware: onboardingAnalytics.firmware,
                seedType: onboardingAnalytics.seedType,
                recoveryStepBack: onboardingAnalytics.recoveryStepBack,
            },
        });
    }, [
        deviceModel,
        isDeviceBackupRequired,
        isDeviceProtectedByPin,
        analytics,
        onboardingAnalytics,
    ]);
};
