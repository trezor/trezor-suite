import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { FirmwareInstallationScreenContent } from '@suite-native/firmware';

import { useExitAlert } from '../hooks/useExitAlert';
import { useNavigateToNextScreenAfterFirmwareInstallation } from '../hooks/useNavigateToNextScreenAfterFirmwareInstallation';

export const FirmwareInstallationScreen = () => {
    const { handleExitButtonPress } = useExitAlert();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { navigateToNextScreenAfterFirmwareInstallation } =
        useNavigateToNextScreenAfterFirmwareInstallation(selectedDeviceKey);

    return (
        <FirmwareInstallationScreenContent
            onCancelAction={handleExitButtonPress}
            onFirmwareInstallationSuccess={navigateToNextScreenAfterFirmwareInstallation}
            isTemporaryRememeberAllowed={false}
            navigationLocation="onboarding"
        />
    );
};
