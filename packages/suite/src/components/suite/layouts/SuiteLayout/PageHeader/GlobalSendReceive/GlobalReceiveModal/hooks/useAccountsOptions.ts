import { useMemo } from 'react';
import { useThrottle } from 'react-use';

import { selectDeviceStaticSessionId } from '@suite-common/device';
import {
    type SuiteSyncDataRootState,
    selectAccountsWithSuiteSyncLabel,
} from '@suite-common/suite-sync';
import { type DeviceKey } from '@suite-common/suite-types';
import { selectAllAccountsToList } from '@suite-common/wallet-core';

import { useSelector } from '#src/hooks/suite/useSelector';

export function useAccountsOptions(deviceKey: DeviceKey | undefined) {
    const baseAccounts = useSelector(state => selectAllAccountsToList(state, deviceKey));
    const deviceStaticSessionId = useSelector(state =>
        selectDeviceStaticSessionId(state, deviceKey),
    );

    const accounts = useSelector((state: SuiteSyncDataRootState) =>
        selectAccountsWithSuiteSyncLabel(state, baseAccounts, deviceStaticSessionId),
    );

    const throttledAccounts = useThrottle(accounts, 1000);

    return useMemo(() => throttledAccounts.map(account => ({ account })), [throttledAccounts]);
}

export type AccountOption = ReturnType<typeof useAccountsOptions>[number];
