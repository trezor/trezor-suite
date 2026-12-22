import { HStack, Text, ToolbarIconButton } from '@suite-native/atoms';
import { Translation, useTranslate } from '@suite-native/intl';
import { ScreenHeader, type ScreenHeaderProps } from '@suite-native/navigation';

import { ConfirmOnTrezorIndicator } from './ConfirmOnTrezorIndicator';

type ConfirmOnTrezorHeaderProps = ScreenHeaderProps & {
    areActionsHidden: boolean;
    onToggleSheet: () => void;
    isCloseButtonDisabled?: boolean;
};
export const ConfirmOnTrezorHeader = ({
    areActionsHidden,
    onToggleSheet,
    closeAction,
    closeActionType = 'back',
    isCloseButtonDisabled = false,
}: ConfirmOnTrezorHeaderProps) => {
    const { translate } = useTranslate();
    const backButtonProps =
        isCloseButtonDisabled || areActionsHidden
            ? { leftIcon: null }
            : { closeAction, closeActionType };

    return (
        <ScreenHeader
            {...backButtonProps}
            customContent={
                <HStack alignItems="center">
                    <Text variant="body-md-strong">
                        <Translation id="device.continueOnTrezor.headerTitle" />
                    </Text>
                    <ConfirmOnTrezorIndicator />
                </HStack>
            }
            rightIcon={
                !areActionsHidden && (
                    <ToolbarIconButton
                        iconName="caretUpDown"
                        accessibilityLabel={translate('device.continueOnTrezor.toggleDetails')}
                        onPress={onToggleSheet}
                    />
                )
            }
        />
    );
};
