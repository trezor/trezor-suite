import { useSelector } from 'react-redux';

import { injectUpdateAccountVisibility } from '@suite-common/suite-sync-types';
import { type Account } from '@suite-common/wallet-types';
import { hasAccountAnyFunds } from '@suite-common/wallet-utils';
import {
    type NativeHiddenAccountsRootState,
    selectCanChangeAccountVisibility,
    selectIsAccountHidden,
} from '@suite-native/accounts';
import { useAlert } from '@suite-native/alerts';
import { Button } from '@suite-native/atoms';
import { featureUsed } from '@suite-native/feature-feedback';
import { Translation } from '@suite-native/intl';
import { useSuiteSyncErrorHandler } from '@suite-native/suite-sync';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type AccountSettingsVisibilityButtonProps = {
    account: Account;
};

export const AccountSettingsVisibilityButton = ({
    account,
}: AccountSettingsVisibilityButtonProps) => {
    const { updateAccountVisibility, dispatch } = useServices(
        injectUpdateAccountVisibility,
        injectDispatch,
    );
    const { handleSuiteSyncError } = useSuiteSyncErrorHandler();
    const { showAlert, hideAlert } = useAlert();

    const canChangeVisibility = useSelector((state: NativeHiddenAccountsRootState) =>
        selectCanChangeAccountVisibility(state, account.deviceState),
    );
    const isHidden = useSelector((state: NativeHiddenAccountsRootState) =>
        selectIsAccountHidden(state, account),
    );

    if (!canChangeVisibility) return null;

    const writeVisibility = async (isHiddenNext: boolean) => {
        const result = await updateAccountVisibility({
            deviceStaticSessionId: account.deviceState,
            accountKey: account.key,
            isHidden: isHiddenNext,
        });

        if (!result.success) {
            handleSuiteSyncError(result.error);

            return;
        }

        dispatch(featureUsed('hide-accounts'));
    };

    const handlePress = () => {
        if (isHidden || !hasAccountAnyFunds(account)) {
            writeVisibility(!isHidden);

            return;
        }

        showAlert({
            pictogramVariant: 'warning',
            title: (
                <Translation id="moduleAccountManagement.accountSettingsScreen.hideAccountAlert.title" />
            ),
            description: (
                <Translation id="moduleAccountManagement.accountSettingsScreen.hideAccountAlert.description" />
            ),
            primaryButtonTitle: (
                <Translation id="moduleAccountManagement.accountSettingsScreen.hideAccountButton" />
            ),
            onPressPrimaryButton: () => {
                hideAlert();
                writeVisibility(true);
            },
            secondaryButtonTitle: <Translation id="generic.buttons.cancel" />,
            onPressSecondaryButton: hideAlert,
        });
    };

    return (
        <Button
            intent="neutral"
            priority="secondary"
            iconLeft={isHidden ? 'eye' : 'eyeSlash'}
            onPress={handlePress}
            testID="@account-detail/settings/visibility-button"
        >
            <Translation
                id={
                    isHidden
                        ? 'moduleAccountManagement.accountSettingsScreen.showAccountButton'
                        : 'moduleAccountManagement.accountSettingsScreen.hideAccountButton'
                }
            />
        </Button>
    );
};
