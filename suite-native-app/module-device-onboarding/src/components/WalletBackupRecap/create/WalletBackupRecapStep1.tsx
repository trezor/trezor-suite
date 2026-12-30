import { VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    SwipeableWalkthroughStep,
    SwipeableWalkthroughStepHeader,
} from '@suite-native/swipeable-walkthrough';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { WalletBackupRecapListItem } from './WalletBackupRecapListItem';
import { walletBackupSecuritySteps } from './presets';

const containerStyle = prepareNativeStyle(() => ({
    width: '100%',
}));

export const WalletBackupRecapStep1 = () => {
    const { applyStyle } = useNativeStyles();

    return (
        <SwipeableWalkthroughStep stepId="walletBackupRecapStep1">
            <SwipeableWalkthroughStepHeader
                callout={
                    <Translation id="moduleDeviceOnboarding.walletBackupRecapScreen.step1.callout" />
                }
                title={
                    <Translation id="moduleDeviceOnboarding.walletBackupRecapScreen.step1.title" />
                }
            />
            <VStack flex={1} marginTop="sp32" spacing="sp32" style={applyStyle(containerStyle)}>
                {walletBackupSecuritySteps.map((item, index) => {
                    const isLast = walletBackupSecuritySteps.length - 1 === index;

                    return (
                        <WalletBackupRecapListItem {...item} isLast={isLast} key={item.labelId} />
                    );
                })}
            </VStack>
        </SwipeableWalkthroughStep>
    );
};
