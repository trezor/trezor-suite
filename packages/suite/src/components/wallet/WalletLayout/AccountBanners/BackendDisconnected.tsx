import { selectFullSelectedAccount } from '@suite/account';
import type { Account } from '@suite-common/wallet-types';

import { useSelector } from '#src/hooks/suite/useSelector';

import { AccountsBackendDisconnected } from './AccountsBackendDisconnected';

type AccountBackendDisconnectedProps = {
    account: Account;
};

// The backend of one account, for a page that names its account itself rather than selecting it.
export const AccountBackendDisconnected = ({ account }: AccountBackendDisconnectedProps) => (
    <AccountsBackendDisconnected networkSymbol={account.symbol} accounts={[account]} />
);

export const BackendDisconnected = () => {
    const selectedAccount = useSelector(selectFullSelectedAccount);

    if (selectedAccount.status !== 'loaded') return null;

    return <AccountBackendDisconnected account={selectedAccount.account} />;
};
