import { FadeInUp, FadeOutUp } from 'react-native-reanimated';

import {
    AnimatedBox,
    BannerInline,
    BottomSheetModal,
    Button,
    Text,
    VStack,
    useBottomSheetModal,
} from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

type DoNotCloseAppBottomSheetTriggerProps = {
    isTriggerDisplayed: boolean;
};

const triggerStyle = prepareNativeStyle(utils => ({
    position: 'absolute',
    top: utils.spacings.sp24,
    width: '100%',
}));

export const DoNotCloseAppBottomSheetTrigger = ({
    isTriggerDisplayed,
}: DoNotCloseAppBottomSheetTriggerProps) => {
    const { applyStyle } = useNativeStyles();
    const { bottomSheetRef, openModal, closeModal } = useBottomSheetModal();

    return (
        <>
            {isTriggerDisplayed && (
                <AnimatedBox
                    entering={FadeInUp}
                    exiting={FadeOutUp}
                    style={applyStyle(triggerStyle)}
                >
                    <BannerInline
                        intent="info"
                        title={
                            <Translation id="firmware.firmwareUpdateProgress.doNotCloseApp.alertBox.title" />
                        }
                        buttonLabel={
                            <Translation id="firmware.firmwareUpdateProgress.doNotCloseApp.alertBox.button" />
                        }
                        onButtonPress={openModal}
                    />
                </AnimatedBox>
            )}
            <BottomSheetModal ref={bottomSheetRef} paddingHorizontal="sp24">
                <VStack spacing="sp24" paddingBottom="sp24">
                    <Text variant="headline-sm" textAlign="center">
                        <Translation id="firmware.firmwareUpdateProgress.doNotCloseApp.alert.title" />
                    </Text>

                    <Button onPress={closeModal} intent="info" priority="primary">
                        <Translation id="firmware.firmwareUpdateProgress.doNotCloseApp.alert.button" />
                    </Button>
                </VStack>
            </BottomSheetModal>
        </>
    );
};
