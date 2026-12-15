import { selectFullSelectedAccount } from '@suite/account';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { HiddenTokensList, WalletLayout, useSelector } from '@trezor/suite';

export const AccountHiddenTokensPage = () => {
    const selectedAccount = useSelector(selectFullSelectedAccount);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    return (
        <WalletLayout title="TR_HIDDEN_TOKENS" account={selectedAccount} isSubpage>
            {selectedAccount.status === 'loaded' && (
                <HiddenTokensList
                    deviceKey={selectedDeviceKey}
                    accountKey={selectedAccount.account.key}
                />
            )}
        </WalletLayout>
    );
};
