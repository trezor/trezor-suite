import { isCodesignBuild } from '@trezor/env-utils';
import { TOR_URLS } from '@trezor/urls';
import { isNotNull, urlToOnion } from '@trezor/utils';

import { type WithSuiteSyncState } from '../suiteSyncSlice';

// The `https://suite-sync.trezor.io/` MUST have the last `/` in the URL.

type Environment = 'dev' | 'local' | 'prod';

type GetSuiteSyncRelayUrlParams = {
    env: Environment;
    isTorEnabled: boolean;
};

const SUITE_SYNC_RELAY_URL: Record<Environment, string> = {
    local: 'http://127.0.0.1:4000/evolu/',
    dev: 'https://suite-sync-dev.suite.sldev.cz/evolu/',
    prod: 'https://suite-sync.trezor.io/evolu/',
};

export const getSuiteSyncRelayUrl = ({ env, isTorEnabled }: GetSuiteSyncRelayUrlParams): string => {
    const url = SUITE_SYNC_RELAY_URL[env];

    return isTorEnabled ? (urlToOnion(url, TOR_URLS) ?? url) : url;
};

const getSuiteSyncRelayUrlEnvironment = (): Environment => (isCodesignBuild() ? 'prod' : 'dev');
type GetSuiteSyncDefaultRelayUrlParams = { isTorEnabled: boolean };

export const getSuiteSyncDefaultRelayUrl = ({
    isTorEnabled,
}: GetSuiteSyncDefaultRelayUrlParams): string =>
    getSuiteSyncRelayUrl({
        env: getSuiteSyncRelayUrlEnvironment(),
        isTorEnabled,
    });

export const getSuiteSyncTrezorRelayUrls = (): string[] =>
    (['dev', 'prod'] as const).flatMap(env => [
        getSuiteSyncRelayUrl({ env, isTorEnabled: false }),
        getSuiteSyncRelayUrl({ env, isTorEnabled: true }),
    ]);

export const selectSuiteSyncCustomRelayUrl = (state: WithSuiteSyncState): string | null => {
    const { suiteSyncRelayUrl } = state.suiteSync.settings;

    return isNotNull(suiteSyncRelayUrl) && suiteSyncRelayUrl.trim() !== ''
        ? suiteSyncRelayUrl
        : null;
};

export const selectSuiteSyncRelayUrl = (state: WithSuiteSyncState, isTorEnabled: boolean): string =>
    selectSuiteSyncCustomRelayUrl(state) ?? getSuiteSyncDefaultRelayUrl({ isTorEnabled });
