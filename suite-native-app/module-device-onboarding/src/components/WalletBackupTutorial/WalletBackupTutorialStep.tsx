import {
    SwipeableWalkthroughStep,
    SwipeableWalkthroughStepHeader,
    type SwipeableWalkthroughStepHeaderProps,
    type SwipeableWalkthroughStepProps,
} from '@suite-native/swipeable-walkthrough';

import { WALLET_BACKUP_TUTORIAL_STEPS_COUNT } from '../../constants';

export type WalletBackupTutorialStepProps = Omit<SwipeableWalkthroughStepProps, 'totalSteps'> &
    SwipeableWalkthroughStepHeaderProps;

export const WalletBackupTutorialStep = ({
    callout,
    title,
    description,
    children,
    ...swipeableWalkthroughStepProps
}: WalletBackupTutorialStepProps) => (
    <SwipeableWalkthroughStep
        {...swipeableWalkthroughStepProps}
        totalSteps={WALLET_BACKUP_TUTORIAL_STEPS_COUNT}
    >
        <SwipeableWalkthroughStepHeader callout={callout} title={title} description={description} />
        {children}
    </SwipeableWalkthroughStep>
);
