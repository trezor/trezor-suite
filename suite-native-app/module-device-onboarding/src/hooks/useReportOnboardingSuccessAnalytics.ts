import { useCallback } from 'react';
import { Platform } from 'react-native';
import { useSelector } from 'react-redux';

import { useAtomValue } from 'jotai';

import {
    type DeviceRootState,
    selectDeviceModel,
    selectIsDeviceBackupRequired,
    selectIsDeviceProtectedByPin,
} from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { useServices } from '@trezor/dependency-injection';

import { onboardingAnalyticsAtom } from '../../atoms';

export const useReportOnboardingSuccessAnalytics = (deviceKey: DeviceKey | undefined) => {
    const deviceModel = useSelector((state: DeviceRootState) =>
        selectDeviceModel(state, deviceKey),
    );
    const isDeviceBackupRequired = useSelector((state: DeviceRootState) =>
        selectIsDeviceBackupRequired(state, deviceKey),
    );
    const isDeviceProtectedByPin = useSelector((state: DeviceRootState) =>
        selectIsDeviceProtectedByPin(state, deviceKey),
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
