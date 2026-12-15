import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    ContinueOnTrezorScreenContent,
    DeviceInteractionScreenWrapper,
} from '@suite-native/device';

import { useHandleNavigateToInitialScreenOnIdle } from '../hooks/useHandleNavigateToInitialScreenOnIdle';

export const ContinueOnTrezorScreen = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    useHandleNavigateToInitialScreenOnIdle(selectedDeviceKey);

    return (
        <DeviceInteractionScreenWrapper>
            <ContinueOnTrezorScreenContent />
        </DeviceInteractionScreenWrapper>
    );
};
