import { selectSelectedDevice } from '@suite-common/device';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';

import { useSelector } from '#src/hooks/suite/useSelector';

// The account a route names may not exist yet: the device is still to connect or be authorized,
// or the discovery, from its start through a passphrase prompt, is still to create the account.
// The wallet layout shows a loader then rather than the exception, and so does an earn page.
export const useIsRouteAccountPending = (): boolean => {
    const device = useSelector(selectSelectedDevice);
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);

    return !device?.state || isDiscoveryRunning;
};
