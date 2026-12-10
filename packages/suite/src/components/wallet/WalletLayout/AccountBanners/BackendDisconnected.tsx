import { selectFullSelectedAccount } from '@suite/account';

import { useSelector } from '#src/hooks/suite/useSelector';

import { AccountsBackendDisconnected } from './AccountsBackendDisconnected';

export const BackendDisconnected = () => {
    const selectedAccount = useSelector(selectFullSelectedAccount);

    if (selectedAccount.status !== 'loaded') return null;

    return (
        <AccountsBackendDisconnected
            networkSymbol={selectedAccount.account.symbol}
            accounts={[selectedAccount.account]}
        />
    );
};
