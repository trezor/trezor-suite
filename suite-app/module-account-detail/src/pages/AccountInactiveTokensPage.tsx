import { selectFullSelectedAccount } from '@suite/account';
import { AccountInactiveTokens, WalletLayout, useSelector } from '@trezor/suite';

export const AccountInactiveTokensPage = () => {
    const selectedAccount = useSelector(selectFullSelectedAccount);

    return (
        <WalletLayout title="TR_NAV_INACTIVE_TOKENS" account={selectedAccount} isSubpage>
            {selectedAccount.status === 'loaded' && (
                <AccountInactiveTokens
                    key={selectedAccount.account.key}
                    selectedAccount={selectedAccount}
                />
            )}
        </WalletLayout>
    );
};
