import { selectDeviceStaticSessionId, selectSelectedDeviceKey } from '@suite-common/device';
import { selectDeviceAccounts, selectDiscoveryForSelectedDevice } from '@suite-common/wallet-core';
import type { WalletParams } from '@suite-common/wallet-types';

import { useSelector } from '#src/hooks/suite/useSelector';
import { getSelectedAccount } from '#src/utils/wallet/accountUtils';

import { type ResolvedRouteAccount, resolveRouteAccount } from './resolveRouteAccount';

export const useRouteParamsAccount = (accountParams: WalletParams): ResolvedRouteAccount => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceStaticSessionId = useSelector(state =>
        selectDeviceStaticSessionId(state, selectedDeviceKey),
    );
    const accounts = useSelector(selectDeviceAccounts);
    const discoveryStatus = useSelector(state => selectDiscoveryForSelectedDevice(state)?.status);

    return resolveRouteAccount({
        matchedAccount: getSelectedAccount(
            deviceStaticSessionId ?? undefined,
            accounts,
            accountParams,
        ),
        discoveryStatus,
    });
};
