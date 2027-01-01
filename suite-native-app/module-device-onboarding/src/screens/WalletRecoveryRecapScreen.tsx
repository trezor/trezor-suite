import { useSharedValue } from 'react-native-reanimated';

import { Screen } from '@suite-native/navigation';
import {
    SwipeableWalkthrough,
    SwipeableWalkthroughCloseButton,
    SwipeableWalkthroughScreenHeader,
} from '@suite-native/swipeable-walkthrough';

import { WalletRecoveryRecapStep1 } from '../components/WalletBackupRecap/recovery/WalletRecoveryRecapStep1';
import { WalletRecoveryRecapStep2 } from '../components/WalletBackupRecap/recovery/WalletRecoveryRecapStep2';
import { useExitAlert } from '../hooks/useExitAlert';

export const WalletRecoveryRecapScreen = () => {
    const currentStepIndex = useSharedValue(0);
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
            <SwipeableWalkthrough currentStepIndex={currentStepIndex}>
                <WalletRecoveryRecapStep1 />
                <WalletRecoveryRecapStep2 />
            </SwipeableWalkthrough>
        </Screen>
    );
};
