import { useSelector } from 'react-redux';

import { type SuiteSettingsRootState, selectMultichainIntroSeenBy } from '@suite/settings';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';

import { MigrationDialog } from './MigrationDialog';
import {
    type MultichainAccountsRootState,
    selectMultichainAccounts,
} from '../multichainAccounts/multichainAccountSelectors';

/**
 * Shows each wallet once how its accounts were grouped. It waits for discovery, so the picture
 * it gives is the whole one.
 */
export const MigrationDialogHost = () => {
    const deviceState = useSelector(selectDeviceStaticSessionId);
    const seenBy = useSelector((state: SuiteSettingsRootState) =>
        selectMultichainIntroSeenBy(state),
    );
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);
    const hasNetworkAccounts = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccounts(state).some(({ allAccountKeys }) => allAccountKeys.length > 0),
    );

    if (
        deviceState === null ||
        isDiscoveryRunning ||
        !hasNetworkAccounts ||
        seenBy?.includes(deviceState) === true
    ) {
        return null;
    }

    return <MigrationDialog deviceState={deviceState} />;
};
