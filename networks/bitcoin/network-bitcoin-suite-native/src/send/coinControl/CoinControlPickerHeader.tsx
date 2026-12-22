import { useAlert } from '@suite-native/alerts';
import { ToolbarIconButton } from '@suite-native/atoms';
import { useTranslate } from '@suite-native/intl';
import { ScreenHeader } from '@suite-native/navigation';

type CoinControlPickerHeaderProps = {
    hasSelection: boolean;
    onClear: () => void;
};

export const CoinControlPickerHeader = ({
    hasSelection,
    onClear,
}: CoinControlPickerHeaderProps) => {
    const { translate } = useTranslate();
    const { showAlert } = useAlert();

    const handleDelete = () => {
        showAlert({
            title: translate('moduleSend.coinControl.disable.title'),
            description: translate('moduleSend.coinControl.disable.description'),
            primaryButtonTitle: translate('moduleSend.coinControl.disable.primaryButton'),
            secondaryButtonTitle: translate('moduleSend.coinControl.disable.secondaryButton'),
            onPressPrimaryButton: onClear,
            primaryButtonColorProps: { intent: 'critical', priority: 'primary' },
            secondaryButtonColorProps: { intent: 'critical', priority: 'secondary' },
        });
    };

    return (
        <ScreenHeader
            title={translate('moduleSend.coinControl.title')}
            closeActionType="close"
            rightIcon={
                hasSelection && (
                    <ToolbarIconButton
                        iconName="trash"
                        intent="critical"
                        accessibilityLabel={translate('moduleSend.coinControl.disable.buttonLabel')}
                        onPress={handleDelete}
                        testID="coin-control-delete-button"
                    />
                )
            }
        />
    );
};
