import { Translation } from '@suite-native/intl';
import {
    SwipeableWalkthroughStep,
    SwipeableWalkthroughStepHeader,
} from '@suite-native/swipeable-walkthrough';

import { WalletRecapStepContent } from '../WalletRecapStepContent';

export const WalletBackupRecapStep3 = () => (
    <SwipeableWalkthroughStep stepId="walletBackupRecapStep3">
        <WalletRecapStepContent>
            <SwipeableWalkthroughStepHeader
                callout={
                    <Translation id="moduleDeviceOnboarding.walletBackupRecapScreen.step3.callout" />
                }
                title={
                    <Translation id="moduleDeviceOnboarding.walletBackupRecapScreen.step3.title" />
                }
            />
        </WalletRecapStepContent>
    </SwipeableWalkthroughStep>
);
