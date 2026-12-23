import { HStack, IconButton, Text } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { ScreenHeader, type ScreenHeaderProps } from '@suite-native/navigation';

import { ConfirmOnTrezorIndicator } from './ConfirmOnTrezorIndicator';

type ConfirmOnTrezorHeaderProps = ScreenHeaderProps & {
    hideActions: boolean;
    onToggleSheet: () => void;
    isCloseButtonDisabled?: boolean;
};
export const ConfirmOnTrezorHeader = ({
    hideActions,
    onToggleSheet,
    closeAction,
    closeActionType = 'back',
    isCloseButtonDisabled = false,
}: ConfirmOnTrezorHeaderProps) => {
    const backButtonProps =
        isCloseButtonDisabled || hideActions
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
                !hideActions && (
                    <IconButton
                        intent="neutral"
                        priority="secondary"
                        size="medium"
                        iconName="caretUpDown"
                        onPress={onToggleSheet}
                    />
                )
            }
        />
    );
};
