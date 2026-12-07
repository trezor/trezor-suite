import { useInterceptNativeNavigation } from '@suite-native/navigation';

import { ContinueOnTrezorScreenContent } from '../components/ContinueOnTrezorScreenContent';
import { DeviceInteractionScreenWrapper } from '../components/DeviceInteractionScreenWrapper';

export const ContinueOnTrezorScreen = () => {
    useInterceptNativeNavigation();

    return (
        <DeviceInteractionScreenWrapper>
            <ContinueOnTrezorScreenContent />
        </DeviceInteractionScreenWrapper>
    );
};
