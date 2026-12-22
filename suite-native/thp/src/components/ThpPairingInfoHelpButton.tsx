import {
    BottomSheetModal,
    Box,
    Button,
    Text,
    ToolbarIconButton,
    VStack,
    useBottomSheetModal,
} from '@suite-native/atoms';
import { Translation, useTranslate } from '@suite-native/intl';

export const ThpPairingInfoHelpButton = () => {
    const { bottomSheetRef, openModal, closeModal } = useBottomSheetModal();
    const { translate } = useTranslate();

    return (
        <Box>
            <ToolbarIconButton
                iconName="question"
                accessibilityLabel={translate('thp.pairingInfo.help.title')}
                onPress={openModal}
            />
            <BottomSheetModal ref={bottomSheetRef} isCloseDisplayed={false}>
                <VStack spacing="sp24">
                    <VStack spacing="sp8">
                        <Text variant="headline-sm" color="contentPrimary">
                            <Translation id="thp.pairingInfo.help.title" />
                        </Text>
                        <Text>
                            <Translation id="thp.pairingInfo.help.description" />
                        </Text>
                    </VStack>
                    <Button onPress={closeModal}>
                        <Translation id="generic.buttons.gotIt" />
                    </Button>
                </VStack>
            </BottomSheetModal>
        </Box>
    );
};
