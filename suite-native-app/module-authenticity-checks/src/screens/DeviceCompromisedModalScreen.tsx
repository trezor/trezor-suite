import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { type RootStackParamList, type RootStackRoutes } from '@suite-native/navigation';
import { exhaustive } from '@trezor/type-utils';

import { DeviceAuthenticityCheckFailModalContent } from '../components/DeviceAuthenticityCheckFailModalContent';
import { DeviceIdCheckFailModalContent } from '../components/DeviceIdCheckFailModalContent';
import { DeviceInvariabilityCheckFailModalContent } from '../components/DeviceInvariabilityCheckFailModalContent';
import { DiscoveryEntropyCheckFailModalContent } from '../components/DiscoveryEntropyCheckFailModalContent';
import { EntropyCheckFailModalContent } from '../components/EntropyCheckFailModalContent';
import { FirmwareAuthenticityCheckFailModalContent } from '../components/FirmwareAuthenticityCheckFailModalContent';
import { useCloseDeviceCompromisedScreen } from '../components/useCloseDeviceCompromisedScreen';

/**
 * Modal can be displayed for:
 * - entropy check failure (wallet creation or discovery)
 * - FW authenticity check failure
 * - device authenticity check failure
 * - device meta checks failure (id, invariability)
 */
export const DeviceCompromisedModalScreen = () => {
    const route = useRoute<RouteProp<RootStackParamList, RootStackRoutes.DeviceCompromisedModal>>();
    const { failedCheck } = route.params;
    const { handleClose } = useCloseDeviceCompromisedScreen();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    if (!failedCheck) {
        console.error('DeviceCompromisedModalScreen requires failedCheck param to be passed');
        handleClose();

        return null;
    }

    switch (failedCheck) {
        case 'device-id':
            return <DeviceIdCheckFailModalContent deviceKey={selectedDeviceKey} />;
        case 'device-invariability':
            return <DeviceInvariabilityCheckFailModalContent deviceKey={selectedDeviceKey} />;
        case 'device-authenticity':
            return <DeviceAuthenticityCheckFailModalContent />;
        case 'entropy':
            return <EntropyCheckFailModalContent />;
        case 'entropy-discovery':
            return <DiscoveryEntropyCheckFailModalContent />;
        case 'firmware-authenticity':
            return <FirmwareAuthenticityCheckFailModalContent deviceKey={selectedDeviceKey} />;
        default:
            return exhaustive(failedCheck);
    }
};
