import { selectSelectedAccount } from '@suite/account';
import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { selectIsSuiteOnline } from '@suite/suite-lifecycle';
import { blockchainActions, startOrRestartDiscoveryThunk } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { isAccountFailed } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { RepeatIcon, WarningIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { AccountExceptionLayout } from '#src/components/wallet/AccountExceptionLayout';
import { FailedAccountsErrors } from '#src/components/wallet/AccountsLoadFailedBanner/FailedAccountsErrors';
import { useSelector } from '#src/hooks/suite/useSelector';
import { selectIsAccountCustomBackendUnreachable } from '#src/selectors/suite/backendSelectors';

/**
 * Handler for 'bundle-exception' in discovery
 * Account couldn't be loaded for multiple reasons:
 * - Discovery throws bundle-exception with code or runtime error
 * - Other @trezor/connect runtime error
 */
type AccountNotLoadedProps = {
    /** The account of a page that names it in its route; the wallet pages read the selected one. */
    account?: Account;
};

export const AccountNotLoaded = ({ account: routeAccount }: AccountNotLoadedProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { device, isLocked } = useDevice();
    // discovery asks the device for the account keys, so a retry without it cannot load anything
    const isDeviceDisconnected = !device?.connected;
    const selectedAccount = useSelector(selectSelectedAccount);
    const account = routeAccount ?? selectedAccount;

    // discovery also fails for reasons unrelated to the backend, e.g. unsupported firmware or device errors
    const isCustomBackendUnreachable = useSelector(
        state =>
            !!account &&
            selectIsSuiteOnline(state) &&
            selectIsAccountCustomBackendUnreachable(state, account),
    );

    const handleRetryClick = () => dispatch(startOrRestartDiscoveryThunk({ trigger: 'retry' }));

    const handleUseDefaultBackendsClick = () => {
        if (!account) return;

        // the wallet middleware hands the default backend to Connect before discovery asks for it
        dispatch(blockchainActions.setBackend({ symbol: account.symbol, type: 'default' }));
        dispatch(startOrRestartDiscoveryThunk({ trigger: 'retry' }));
    };

    const retryAction = {
        key: 'retry',
        'data-testid': '@accounts/account-not-loaded/retry-button',
        iconLeft: RepeatIcon,
        isDisabled: isDeviceDisconnected,
        isLoading: !isDeviceDisconnected && isLocked(),
        onClick: handleRetryClick,
        children: <Translation id="TR_RETRY" />,
    };

    if (isCustomBackendUnreachable) {
        return (
            <AccountExceptionLayout
                data-testid="@accounts/account-not-loaded"
                title={<Translation id="TR_CUSTOM_BACKEND_UNREACHABLE" />}
                description={<Translation id="TR_CUSTOM_BACKEND_UNREACHABLE_DESCRIPTION" />}
                icon={WarningIcon}
                iconVariant="warning"
                actions={[
                    {
                        key: 'use-default-backends',
                        'data-testid': '@accounts/account-not-loaded/use-default-backends',
                        intent: 'warning',
                        isDisabled: isLocked(),
                        onClick: handleUseDefaultBackendsClick,
                        children: <Translation id="TR_USE_DEFAULT_BACKENDS" />,
                    },
                    retryAction,
                ]}
            />
        );
    }

    return (
        <AccountExceptionLayout
            data-testid="@accounts/account-not-loaded"
            title={<Translation id="TR_ACCOUNT_LOAD_FAILED_TITLE" />}
            description={
                <>
                    <Translation
                        id={
                            isDeviceDisconnected
                                ? 'TR_ACCOUNTS_LOAD_FAILED_CONNECT_DEVICE'
                                : 'TR_ACCOUNT_LOAD_FAILED_DESCRIPTION'
                        }
                    />
                    {account && isAccountFailed(account) && (
                        <FailedAccountsErrors accounts={[account]} />
                    )}
                </>
            }
            icon={WarningIcon}
            iconVariant="warning"
            actions={[retryAction]}
        />
    );
};
