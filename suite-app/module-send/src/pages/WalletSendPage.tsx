import { selectFullSelectedAccount } from '@suite/account';
import { selectRouteName } from '@suite/router';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { SendForm, WalletLayout, useSelector } from '@trezor/suite';

export const WalletSendPage = () => {
    const selectedAccount = useSelector(selectFullSelectedAccount);
    const currentRoute = useSelector(selectRouteName);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    // Workaround for a send-form race condition that still needs fixing: loaded account state
    // alone is insufficient; the route must also match.
    if (selectedAccount.status !== 'loaded' || currentRoute !== 'wallet-send') {
        return <WalletLayout title="TR_NAV_SEND" account={selectedAccount} />;
    }

    return <SendForm selectedAccount={selectedAccount} deviceKey={selectedDeviceKey} />;
};
