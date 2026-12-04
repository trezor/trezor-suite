import { selectDeviceStaticSessionId } from '@suite-common/device';
import { selectDeviceAccounts } from '@suite-common/wallet-core';
import type { Account, WalletParams } from '@suite-common/wallet-types';

import { useSelector } from '#src/hooks/suite/useSelector';
import { getSelectedAccount } from '#src/utils/wallet/accountUtils';

export const useRouteParamsAccount = (accountParams: WalletParams): Account | undefined => {
    const deviceStaticSessionId = useSelector(selectDeviceStaticSessionId);
    const accounts = useSelector(selectDeviceAccounts);

    return (
        getSelectedAccount(deviceStaticSessionId ?? undefined, accounts, accountParams) ?? undefined
    );
};
