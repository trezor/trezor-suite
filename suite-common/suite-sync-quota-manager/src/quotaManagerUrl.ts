import { isCodesignBuild } from '@trezor/env-utils';
import { TOR_URLS } from '@trezor/urls';
import { isNotNull, urlToOnion } from '@trezor/utils';

import { type WithSuiteSyncQuotaManagerState } from './quotaManagerSelectors';

type Environment = 'dev' | 'local' | 'prod';

const QUOTA_MANAGER_URL: Record<Environment, string> = {
    dev: 'https://suite-sync-dev.suite.sldev.cz/quota-manager/',
    local: 'http://127.0.0.1:4001/',
    prod: 'https://suite-sync.trezor.io/quota-manager/',
};

export type GetQuotaManagerUrl = () => string;

export type GetQuotaManagerUrlDep = {
    getQuotaManagerUrl: GetQuotaManagerUrl;
};

const getQuotaManagerUrlEnvironment = (): Environment => (isCodesignBuild() ? 'prod' : 'dev');

type GetQuotaManagerUrlParams = {
    env: Environment;
    isTorEnabled: boolean;
};

export const getQuotaManagerUrl = ({ env, isTorEnabled }: GetQuotaManagerUrlParams) => {
    const url = QUOTA_MANAGER_URL[env];

    return isTorEnabled ? (urlToOnion(url, TOR_URLS) ?? url) : url;
};

type GetQuotaManagerDefaultUrlParams = { isTorEnabled: boolean };

export const getQuotaManagerDefaultUrl = ({ isTorEnabled }: GetQuotaManagerDefaultUrlParams) =>
    getQuotaManagerUrl({ env: getQuotaManagerUrlEnvironment(), isTorEnabled });

export const selectQuotaManagerCustomUrl = (state: WithSuiteSyncQuotaManagerState) => {
    const { baseUrl } = state.suiteSyncQuotaManager;

    return isNotNull(baseUrl) && baseUrl.trim() !== '' ? baseUrl : null;
};

export const selectQuotaManagerUrl = (
    state: WithSuiteSyncQuotaManagerState,
    isTorEnabled: boolean,
) => selectQuotaManagerCustomUrl(state) ?? getQuotaManagerDefaultUrl({ isTorEnabled });
