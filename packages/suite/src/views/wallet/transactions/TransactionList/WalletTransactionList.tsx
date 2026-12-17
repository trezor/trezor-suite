import { selectDeviceStaticSessionId, selectSelectedDeviceLabelOrName } from '@suite-common/device';
import {
    selectAllSuccessfulAccountsToList,
    selectHasRunningDiscovery,
} from '@suite-common/wallet-core';

import { useSelector } from '#src/hooks/suite/useSelector';

import { MultiAccountTransactionList } from './MultiAccountTransactionList';

/** Every transaction of the selected wallet: all its accounts, on all its networks. */
export const WalletTransactionList = () => {
    const accounts = useSelector(selectAllSuccessfulAccountsToList);
    const deviceState = useSelector(selectDeviceStaticSessionId);
    const deviceLabel = useSelector(selectSelectedDeviceLabelOrName);
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);

    return (
        <MultiAccountTransactionList
            // The search and the page belong to one wallet. Its accounts change while discovery
            // runs, so the list is not keyed by them as a list of fixed accounts is.
            key={deviceState}
            accounts={accounts}
            isExportable
            exportName={deviceLabel}
            areAccountsLoading={isDiscoveryRunning}
            data-testid="@wallet/history/transaction-list"
        />
    );
};
