import { HoldToConfirmButton } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    SwipeableWalkthroughStep,
    SwipeableWalkthroughStepHeader,
} from '@suite-native/swipeable-walkthrough';

import { useOnWalletRecapFinishedNavigation } from '../../../hooks/useOnWalletRecapFinishedNavigation';
import { WalletRecapStepContent } from '../WalletRecapStepContent';

export const WalletBackupRecapStep4 = () => {
    const { onWalletRecapFinishedNavigation } = useOnWalletRecapFinishedNavigation();

    return (
        <SwipeableWalkthroughStep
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
                        <Translation id="moduleDeviceOnboarding.walletBackupRecapScreen.step4.callout" />
                    }
                    title={
                        <Translation id="moduleDeviceOnboarding.walletBackupRecapScreen.step4.title" />
                    }
                />
            </WalletRecapStepContent>
        </SwipeableWalkthroughStep>
    );
};
