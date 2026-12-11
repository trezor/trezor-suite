import { useMemo } from 'react';

import { useDesktopTorStatus } from '@suite/tor-desktop';
import { useWebTorStatus } from '@suite/tor-web';
import { injectWardStorage } from '@suite/ward-storage';
import {
    type ReconnectAllRelaysParams,
    injectDisconnectAllRelays,
    injectReconnectAllRelays,
} from '@suite-common/suite-sync-types';
import { useServices } from '@trezor/dependency-injection';

import { useTorReconnectionLifecycle } from './useTorReconnectionLifecycle';

export const useTor = () => {
    const { reconnectAllRelays, disconnectAllRelays, wardStorage } = useServices(
        injectReconnectAllRelays,
        injectDisconnectAllRelays,
        injectWardStorage,
    );

    // IMPORTANT: This is the place to register all services
    //            that need to disconnect/reconnect when
    //            Tor is changing the state.
    const torReconnectionLifecycleParams = useMemo(
        () => ({
            reconnect: (params: ReconnectAllRelaysParams) => {
                reconnectAllRelays(params);
                wardStorage.reconnectRelays(params);
            },
            disconnect: () => {
                disconnectAllRelays();
                wardStorage.disconnectRelays();
            },
        }),
        [disconnectAllRelays, reconnectAllRelays, wardStorage],
    );

    const handleTorReconnection = useTorReconnectionLifecycle(torReconnectionLifecycleParams);

    // Each platform derives Tor status differently: web from the onion domain,
    // desktop from the local Tor daemon events. Both feed the shared reconnection lifecycle.
    useWebTorStatus({ onStatusChange: handleTorReconnection });
    useDesktopTorStatus({ onStatusChange: handleTorReconnection });
};
