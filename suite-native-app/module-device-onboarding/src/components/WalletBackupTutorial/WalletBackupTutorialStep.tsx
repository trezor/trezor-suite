import {
    SwipeableWalkthroughStep,
    SwipeableWalkthroughStepHeader,
    type SwipeableWalkthroughStepHeaderProps,
    type SwipeableWalkthroughStepProps,
} from '@suite-native/swipeable-walkthrough';

export type WalletBackupTutorialStepProps = SwipeableWalkthroughStepProps &
    SwipeableWalkthroughStepHeaderProps;

export const WalletBackupTutorialStep = ({
    callout,
    title,
    description,
    children,
    ...swipeableWalkthroughStepProps
}: WalletBackupTutorialStepProps) => (
    <SwipeableWalkthroughStep {...swipeableWalkthroughStepProps}>
        <SwipeableWalkthroughStepHeader callout={callout} title={title} description={description} />
        {children}
    </SwipeableWalkthroughStep>
);
