import { useAlert } from '@suite-native/alerts';
import { useTranslate } from '@suite-native/intl';

export const useAccountAlerts = () => {
    const { showAlert, hideAlert } = useAlert();
    const { translate } = useTranslate();

    const showViewOnlyAddAccountAlert = () =>
        showAlert({
            title: translate('moduleAccounts.viewOnlyAddAccountAlert.title'),
            description: translate('moduleAccounts.viewOnlyAddAccountAlert.description'),
            primaryButtonTitle: translate('generic.buttons.gotIt'),
            onPressPrimaryButton: hideAlert,
        });

    const showAddAccountKindAlert = ({
        onAddTrezorAccount,
        onAddWatchOnlyAccount,
    }: {
        onAddTrezorAccount: () => void;
        onAddWatchOnlyAccount: () => void;
    }) =>
        showAlert({
            title: translate('moduleAccounts.addAccountKindAlert.title'),
            description: translate('moduleAccounts.addAccountKindAlert.description'),
            primaryButtonTitle: translate('moduleAccounts.addAccountKindAlert.trezorAccount'),
            onPressPrimaryButton: onAddTrezorAccount,
            secondaryButtonTitle: translate('moduleAccounts.addAccountKindAlert.watchOnlyAccount'),
            onPressSecondaryButton: onAddWatchOnlyAccount,
            isClosableByOutsidePress: true,
            testID: '@accounts/add-account-kind-alert',
        });

    return { showViewOnlyAddAccountAlert, showAddAccountKindAlert };
};
