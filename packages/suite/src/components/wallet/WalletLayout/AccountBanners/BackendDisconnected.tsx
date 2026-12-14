import { selectFullSelectedAccount } from '@suite/account';
import type { Account } from '@suite-common/wallet-types';
import { isTrezorConnectBackendType, tryGetAccountIdentity } from '@suite-common/wallet-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { BackendConnectionDisconnected } from './BackendConnectionDisconnected';

type AccountBackendDisconnectedProps = {
    account: Account;
};

// The backend of one account, for a page that names its account itself rather than selecting it.
export const AccountBackendDisconnected = ({ account }: AccountBackendDisconnectedProps) => {
    // TODO: Handle non-standard backends differently.
    if (!isTrezorConnectBackendType(account.backendType)) return null;

    return (
        <BackendConnectionDisconnected
            symbol={account.symbol}
            identity={tryGetAccountIdentity(account)}
        />
    );
};

export const BackendDisconnected = () => {
    const selectedAccount = useSelector(selectFullSelectedAccount);

    if (selectedAccount.status !== 'loaded') return null;

    return <AccountBackendDisconnected account={selectedAccount.account} />;
};
