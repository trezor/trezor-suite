import { useMemo } from 'react';
import { useThrottle } from 'react-use';

import { selectDeviceStaticSessionId } from '@suite-common/device';
import {
    type SuiteSyncDataRootState,
    selectAccountsWithSuiteSyncLabel,
} from '@suite-common/suite-sync';
import { selectAllAccountsToList } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';

import { useSelector } from '#src/hooks/suite/useSelector';

export function useAccountsOptions(allowedAccounts?: Account[]) {
    const baseAccounts = useSelector(selectAllAccountsToList);
    const deviceStaticSessionId = useSelector(selectDeviceStaticSessionId);

    const accounts = useSelector((state: SuiteSyncDataRootState) =>
        selectAccountsWithSuiteSyncLabel(
            state,
            allowedAccounts ?? baseAccounts,
            deviceStaticSessionId,
        ),
    );

    const throttledAccounts = useThrottle(accounts, 1000);

    const visibleAccounts = allowedAccounts ? accounts : throttledAccounts;

    return useMemo(() => visibleAccounts.map(account => ({ account })), [visibleAccounts]);
}

export type AccountOption = ReturnType<typeof useAccountsOptions>[number];
