import { useDerivedValue, useSharedValue } from 'react-native-reanimated';

import { Screen } from '@suite-native/navigation';
import {
    SwipeableWalkthrough,
    SwipeableWalkthroughCloseButton,
    SwipeableWalkthroughScreenHeader,
} from '@suite-native/swipeable-walkthrough';

import { WalletBackupRecapStep1 } from '../components/WalletBackupRecap/create/WalletBackupRecapStep1';
import { WalletBackupRecapStep2 } from '../components/WalletBackupRecap/create/WalletBackupRecapStep2';
import { WalletBackupRecapStep3 } from '../components/WalletBackupRecap/create/WalletBackupRecapStep3';
import { WalletBackupRecapStep4 } from '../components/WalletBackupRecap/create/WalletBackupRecapStep4';
import { useExitAlert } from '../hooks/useExitAlert';

export const WalletBackupRecapScreen = () => {
    const currentStepIndex = useSharedValue(0);
    const isStep2Focused = useDerivedValue(() => currentStepIndex.value === 1);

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
                <WalletBackupRecapStep1 />
                <WalletBackupRecapStep2 isFocused={isStep2Focused} />
                <WalletBackupRecapStep3 />
                <WalletBackupRecapStep4 />
            </SwipeableWalkthrough>
        </Screen>
    );
};
