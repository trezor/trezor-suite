import { useEffect, useState } from 'react';
import { Dimensions, PixelRatio, Platform } from 'react-native';
import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectDeviceLanguage,
    selectRememberedHiddenWalletsCount,
    selectRememberedStandardWalletsCount,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { useDiscreetMode } from '@suite-common/discreet-mode';
import {
    formatExperimentVariantsForAnalytics,
    selectActiveExperimentsWithVariants,
} from '@suite-common/message-system';
import { UNIT_ABBREVIATIONS } from '@suite-common/suite-constants';
import { selectIsSuiteSyncEnabled } from '@suite-common/suite-sync';
import {
    selectBaseCurrency,
    selectBitcoinAmountUnit,
    selectEnabledNetworks,
} from '@suite-common/wallet-core';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { selectIsBiometricsEnabled } from '@suite-native/biometrics';
import { selectSupportedLanguageLocale } from '@suite-native/intl';
import { selectIsOnboardingFinished } from '@suite-native/settings';
import { useUserColorScheme } from '@suite-native/theme';
import { selectIsAppBootstrapped } from '@suite-native-app/state';
import { useServices } from '@trezor/dependency-injection';

export const useReportAppInitToAnalytics = () => {
    const [initWasReported, setInitWasReported] = useState(false);
    const { analytics } = useServices(injectNativeAnalytics);
    const isAppBootstrapped = useSelector(selectIsAppBootstrapped);
    const isOnboardingFinished = useSelector(selectIsOnboardingFinished);
    const { userColorScheme } = useUserColorScheme();
    const { isDiscreetMode } = useDiscreetMode();
    const currencyCode = useSelector(selectBaseCurrency);
    const bitcoinUnit = useSelector(selectBitcoinAmountUnit);
    const isBiometricsOptionEnabled = useSelector(selectIsBiometricsEnabled);
    const rememberedStandardWallets = useSelector(selectRememberedStandardWalletsCount);
    const rememberedHiddenWallets = useSelector(selectRememberedHiddenWalletsCount);
    const enabledNetworks = useSelector(selectEnabledNetworks);
    const appLanguage = useSelector(selectSupportedLanguageLocale);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceLanguage = useSelector((state: DeviceRootState) =>
        selectDeviceLanguage(state, selectedDeviceKey),
    );
    const isSuiteSyncEnabled = useSelector(selectIsSuiteSyncEnabled);
    const activeExperimentsWithVariants = useSelector(selectActiveExperimentsWithVariants);

    useEffect(() => {
        if (isAppBootstrapped && isOnboardingFinished && !initWasReported) {
            setInitWasReported(true);
            analytics.report({
                type: events.appReadyEvent.name,
                payload: {
                    appLanguage,
                    deviceLanguage,
                    osName: Platform.OS,
                    osVersion: Platform.Version,
                    screenHeight: Dimensions.get('screen').height,
                    screenWidth: Dimensions.get('screen').width,
                    pixelDensity: PixelRatio.get(),
                    fontScale: PixelRatio.getFontScale(),
                    bitcoinUnit: UNIT_ABBREVIATIONS[bitcoinUnit],
                    localCurrency: currencyCode,
                    theme: userColorScheme,
                    discreetMode: isDiscreetMode,
                    isBiometricsEnabled: isBiometricsOptionEnabled,
                    rememberedStandardWallets,
                    rememberedHiddenWallets,
                    enabledNetworks,
                    labeling: isSuiteSyncEnabled ? 'suite-sync' : 'off',
                    experimentVariants: formatExperimentVariantsForAnalytics(
                        activeExperimentsWithVariants,
                    ),
                },
            });
        }
    }, [
        isAppBootstrapped,
        isOnboardingFinished,
        initWasReported,
        currencyCode,
        bitcoinUnit,
        userColorScheme,
        isDiscreetMode,
        isBiometricsOptionEnabled,
        rememberedStandardWallets,
        rememberedHiddenWallets,
        enabledNetworks,
        appLanguage,
        deviceLanguage,
        isSuiteSyncEnabled,
        activeExperimentsWithVariants,
        analytics,
    ]);
};
