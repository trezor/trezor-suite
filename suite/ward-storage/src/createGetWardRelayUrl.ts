import {
    type WithSuiteSyncState,
    isUsingTrezorServer,
    selectSuiteSyncRelayUrl,
} from '@suite-common/suite-sync';
import {
    type WithSuiteSyncQuotaManagerState,
    selectEnforceQuotaManager,
} from '@suite-common/suite-sync-quota-manager';

export type GetWardRelayUrlDeps = {
    getState: () => WithSuiteSyncState & WithSuiteSyncQuotaManagerState;
};

export type GetWardRelayUrlParams = {
    isTorEnabled: boolean;
};

/** The relay WARD owners sync through: Suite Sync's, or null to keep WARD local. */
export type GetWardRelayUrl = (params: GetWardRelayUrlParams) => string | null;

export type GetWardRelayUrlDep = {
    getWardRelayUrl: GetWardRelayUrl;
};

export const createGetWardRelayUrl =
    (deps: GetWardRelayUrlDeps): GetWardRelayUrl =>
    ({ isTorEnabled }) => {
        const relayUrl = selectSuiteSyncRelayUrl(deps.getState(), isTorEnabled);

        // Where Suite Sync needs the Quota Manager, the relay admits only owners with storage,
        // and nothing gives WARD owners any yet. Such a relay would refuse them while Evolu kept
        // reconnecting, so WARD stays local there.
        return isUsingTrezorServer(relayUrl) || selectEnforceQuotaManager(deps.getState())
            ? null
            : relayUrl;
    };
