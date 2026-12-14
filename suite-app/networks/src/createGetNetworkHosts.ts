import type { FunctionComponent } from 'react';

import { isNotNull } from '@trezor/utils';

import type { SuiteNetworkModuleRepositoryDep } from './SuiteNetworkModuleRepository';

export type GetNetworkHostsDeps = SuiteNetworkModuleRepositoryDep;

export type GetNetworkHosts = () => readonly FunctionComponent[];

export type GetNetworkHostsDep = {
    getNetworkHosts: GetNetworkHosts;
};

export const createGetNetworkHosts = (deps: GetNetworkHostsDeps): GetNetworkHosts => {
    const networkHosts = deps.suiteNetworkModuleRepository
        .getAll()
        .map(networkModule => networkModule.Host)
        .filter(isNotNull);

    return () => networkHosts;
};

export const injectGetNetworkHosts = (services: any): GetNetworkHostsDep => ({
    getNetworkHosts: services.getNetworkHosts,
});
