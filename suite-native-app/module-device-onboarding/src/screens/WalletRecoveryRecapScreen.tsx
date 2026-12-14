import { useSharedValue } from 'react-native-reanimated';
import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { Screen } from '@suite-native/navigation';
import {
    SwipeableWalkthrough,
    SwipeableWalkthroughCloseButton,
    SwipeableWalkthroughScreenHeader,
} from '@suite-native/swipeable-walkthrough';

import {
    WALLET_RECOVERY_RECAP_STEPS,
    WalletRecoveryRecapStep1,
} from '../components/WalletBackupRecap/recovery/WalletRecoveryRecapStep1';
import { WalletRecoveryRecapStep2 } from '../components/WalletBackupRecap/recovery/WalletRecoveryRecapStep2';
import { useExitAlert } from '../hooks/useExitAlert';

export const WalletRecoveryRecapScreen = () => {
    const currentStepIndex = useSharedValue(0);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { handleExitButtonPress } = useExitAlert();

    return (
        <Screen
            header={
                <SwipeableWalkthroughScreenHeader
                    currentStepIndex={currentStepIndex}
                    CustomBackButton={SwipeableWalkthroughCloseButton}
                    onPressBack={handleExitButtonPress}
                />
            }
            isScrollable={false}
            noHorizontalPadding
        >
            <SwipeableWalkthrough
                currentStepIndex={currentStepIndex}
                totalSteps={WALLET_RECOVERY_RECAP_STEPS}
            >
                <WalletRecoveryRecapStep1 currentStepIndex={currentStepIndex} />
                <WalletRecoveryRecapStep2
                    currentStepIndex={currentStepIndex}
                    deviceKey={selectedDeviceKey}
                />
            </SwipeableWalkthrough>
        </Screen>
    );
};
