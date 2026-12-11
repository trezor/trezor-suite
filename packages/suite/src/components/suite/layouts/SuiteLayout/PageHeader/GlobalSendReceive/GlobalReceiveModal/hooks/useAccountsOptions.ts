import { useMemo } from 'react';
import { useThrottle } from 'react-use';

import { selectDeviceStaticSessionId, selectSelectedDeviceKey } from '@suite-common/device';
import {
    type SuiteSyncDataRootState,
    selectAccountsWithSuiteSyncLabel,
} from '@suite-common/suite-sync';
import { selectAllAccountsToList } from '@suite-common/wallet-core';

import { useSelector } from '#src/hooks/suite/useSelector';

export function useAccountsOptions() {
    const baseAccounts = useSelector(selectAllAccountsToList);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceStaticSessionId = useSelector(state =>
        selectDeviceStaticSessionId(state, selectedDeviceKey),
    );

    const accounts = useSelector((state: SuiteSyncDataRootState) =>
        selectAccountsWithSuiteSyncLabel(state, baseAccounts, deviceStaticSessionId),
    );

    const throttledAccounts = useThrottle(accounts, 1000);

    return useMemo(() => throttledAccounts.map(account => ({ account })), [throttledAccounts]);
}

export type AccountOption = ReturnType<typeof useAccountsOptions>[number];
