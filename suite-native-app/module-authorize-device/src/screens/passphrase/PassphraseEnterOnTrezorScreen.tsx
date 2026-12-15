import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { Text } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { AuthorizeDeviceStackRoutes, useNavigateToInitialScreen } from '@suite-native/navigation';
import {
    PassphraseContentScreenWrapper,
    PassphraseEnterOnTrezorScreenContent,
} from '@suite-native/passphrase';
import TrezorConnect from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';

import { useHandleNavigateToInitialScreenOnIdle } from '../../hooks/useHandleNavigateToInitialScreenOnIdle';

export const PassphraseEnterOnTrezorScreen = () => {
    const navigateToInitialScreen = useNavigateToInitialScreen();
    const { analytics } = useServices(injectNativeAnalytics);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    useHandleNavigateToInitialScreenOnIdle(selectedDeviceKey);

    const handleCancel = () => {
        analytics.report({
            type: events.passphraseExitEvent.name,
            payload: { screen: AuthorizeDeviceStackRoutes.PassphraseEnterOnTrezor },
        });
        TrezorConnect.cancel();
        navigateToInitialScreen();
    };

    return (
        <PassphraseContentScreenWrapper
            deviceKey={selectedDeviceKey}
            title={<Translation id="modulePassphrase.title" />}
            subtitle={
                <Translation
                    id="modulePassphrase.subtitle"
                    values={{
                        bold: chunks => <Text variant="body-md-strong">{chunks}</Text>,
                    }}
                />
            }
        >
            <PassphraseEnterOnTrezorScreenContent
                deviceKey={selectedDeviceKey}
                onCancel={handleCancel}
            />
        </PassphraseContentScreenWrapper>
    );
};
