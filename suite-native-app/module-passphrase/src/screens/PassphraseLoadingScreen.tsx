import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { type DeviceRootState, selectSelectedDeviceKey } from '@suite-common/device';
import { type DiscoveryRootState } from '@suite-common/wallet-core';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { Spinner, type SpinnerLoadingState, Text, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { Screen, useNavigateToInitialScreen } from '@suite-native/navigation';
import { PassphraseScreenHeader, selectPassphraseDeviceNotEmpty } from '@suite-native/passphrase';
import { useServices } from '@trezor/dependency-injection';

export const PassphraseLoadingScreen = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isDeviceNotEmpty = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectPassphraseDeviceNotEmpty(state, selectedDeviceKey),
    );
    const navigateToInitialScreen = useNavigateToInitialScreen();
    const { analytics } = useServices(injectNativeAnalytics);
    const [loadingResult, setLoadingResult] = useState<SpinnerLoadingState>('idle');

    useEffect(() => {
        if (isDeviceNotEmpty !== null) {
            setLoadingResult('success');
        }
    }, [isDeviceNotEmpty]);

    const handleSuccess = () => {
        if (isDeviceNotEmpty) {
            analytics.report({
                type: events.passphraseFlowFinishedEvent.name,
                payload: { isEmptyWallet: false },
            });
            navigateToInitialScreen();
        }
    };

    return (
        <Screen header={<PassphraseScreenHeader deviceKey={selectedDeviceKey} />}>
            <VStack flex={1} justifyContent="center" alignItems="center" spacing="sp32">
                <Spinner loadingState={loadingResult} onComplete={handleSuccess} />
                <VStack spacing="sp4">
                    <Text variant="headline-sm" textAlign="center">
                        <Translation id="modulePassphrase.loading.title" />
                    </Text>
                    <Text variant="body-md" textAlign="center" color="contentSecondary">
                        <Translation id="modulePassphrase.loading.subtitle" />
                    </Text>
                </VStack>
            </VStack>
        </Screen>
    );
};
