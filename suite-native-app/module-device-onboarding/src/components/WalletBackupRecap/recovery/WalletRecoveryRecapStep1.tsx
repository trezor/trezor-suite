import { Translation } from '@suite-native/intl';
import {
    SwipeableWalkthroughStep,
    SwipeableWalkthroughStepHeader,
} from '@suite-native/swipeable-walkthrough';

import { WalletRecapStepContent } from '../../WalletBackupRecap/WalletRecapStepContent';

export const WalletRecoveryRecapStep1 = () => (
    <SwipeableWalkthroughStep stepId="walletRecoveryRecapStep1">
        <WalletRecapStepContent>
            <SwipeableWalkthroughStepHeader
                callout={
                    <Translation id="moduleDeviceOnboarding.walletRecoveryRecapScreen.step1.callout" />
                }
                title={
                    <Translation id="moduleDeviceOnboarding.walletRecoveryRecapScreen.step1.title" />
                }
            />
        </WalletRecapStepContent>
    </SwipeableWalkthroughStep>
);
