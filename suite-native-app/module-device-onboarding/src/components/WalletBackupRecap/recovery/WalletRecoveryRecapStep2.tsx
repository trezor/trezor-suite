import { HoldToConfirmButton } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    SwipeableWalkthroughStep,
    SwipeableWalkthroughStepHeader,
} from '@suite-native/swipeable-walkthrough';

import { useOnWalletRecapFinishedNavigation } from '../../../hooks/useOnWalletRecapFinishedNavigation';
import { WalletRecapStepContent } from '../../WalletBackupRecap/WalletRecapStepContent';

export const WalletRecoveryRecapStep2 = () => {
    const { onWalletRecapFinishedNavigation } = useOnWalletRecapFinishedNavigation();

    return (
        <SwipeableWalkthroughStep
            stepId="walletRecoveryRecapStep2"
            continueButton={
                <HoldToConfirmButton
                    onSuccess={onWalletRecapFinishedNavigation}
                    buttonLabelId="moduleDeviceOnboarding.walletBackupRecapScreen.step4.holdToConfirmButton"
                />
            }
        >
            <WalletRecapStepContent>
                <SwipeableWalkthroughStepHeader
                    callout={
                        <Translation id="moduleDeviceOnboarding.walletRecoveryRecapScreen.step2.callout" />
                    }
                    title={
                        <Translation id="moduleDeviceOnboarding.walletRecoveryRecapScreen.step2.title" />
                    }
                />
            </WalletRecapStepContent>
        </SwipeableWalkthroughStep>
    );
};
