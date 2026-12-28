import { useSelector } from 'react-redux';

import { selectIsDeviceConnected } from '@suite-common/device';
import { BannerInline } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { ThpPairingInfoHelpButton, ThpPairingInfoScreenContent } from '@suite-native/thp';

import { NonClosableDeviceOnboardingScreen } from '../components/NonClosableDeviceOnboardingScreen';
import { useInitiateThpConnection } from '../hooks/useInitiateThpConnection';

export const ThpPairingInfoScreen = () => {
    const { initiateThpConnection } = useInitiateThpConnection();
    const isDeviceConnected = useSelector(selectIsDeviceConnected);

    return (
        <NonClosableDeviceOnboardingScreen screenHeaderRightIcon={<ThpPairingInfoHelpButton />}>
            {!isDeviceConnected && (
                <BannerInline
                    intent="warning"
                    title={
                        <Translation id="moduleSend.review.deviceDisconnectedAlert.description" />
                    }
                />
            )}
            <ThpPairingInfoScreenContent
                onContinue={isDeviceConnected ? initiateThpConnection : undefined}
            />
        </NonClosableDeviceOnboardingScreen>
    );
};
