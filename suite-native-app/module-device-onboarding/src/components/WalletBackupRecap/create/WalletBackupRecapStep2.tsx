import { type SharedValue } from 'react-native-reanimated';
import { useSelector } from 'react-redux';

import { Box, Text, VStack } from '@suite-native/atoms';
import { useIsMultiline } from '@suite-native/helpers';
import { Translation, selectLocale } from '@suite-native/intl';
import { SwipeableWalkthroughStep } from '@suite-native/swipeable-walkthrough';

import { Underline } from './Underline';
import { WalletRecapStepContent } from '../WalletRecapStepContent';

type WalletBackupRecapStep2Props = {
    isFocused: SharedValue<boolean>;
};

export const WalletBackupRecapStep2 = ({ isFocused }: WalletBackupRecapStep2Props) => {
    const locale = useSelector(selectLocale);

    const { onTextLayout, numberOfLines } = useIsMultiline('headline-md');

    // We can be sure that the underline word `Never` is at the beginning of the sentence for english locale only.
    const isUnderlineVisible = numberOfLines === 2 && locale === 'en-US';

    return (
        <SwipeableWalkthroughStep stepId="walletBackupRecapStep2">
            <WalletRecapStepContent>
                <VStack spacing="sp12" alignItems="center">
                    <Text variant="body-md-strong" color="contentBrand" textAlign="center">
                        <Translation id="moduleDeviceOnboarding.walletBackupRecapScreen.step2.callout" />
                    </Text>
                    <Box>
                        <Box alignSelf="center">
                            <Text variant="headline-md" textAlign="center" onLayout={onTextLayout}>
                                <Translation id="moduleDeviceOnboarding.walletBackupRecapScreen.step2.title" />
                            </Text>
                            {isUnderlineVisible && <Underline isFocused={isFocused} />}
                        </Box>
                    </Box>
                </VStack>
            </WalletRecapStepContent>
        </SwipeableWalkthroughStep>
    );
};
