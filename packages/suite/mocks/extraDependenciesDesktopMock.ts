import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { createAddressValidator } from '@suite-common/address';
import {
    createFindNetworkSymbolForProtocol,
    createGetNetworkConfig,
    createNetworkModuleRepository,
    createNetworksCompositionRoot,
} from '@suite-common/networks';
import { type ExtraDependenciesStatic } from '@suite-common/redux-extra-dependencies';
import { extraDependenciesCommonMock } from '@suite-common/test-utils';
import { ok } from '@trezor/type-utils';

import { type SuiteServices, extraDependencies } from '../src/support/extraDependencies';

type ExtraDependenciesSuiteMock = ExtraDependenciesStatic & { services: SuiteServices };

const networkModules = createNetworksCompositionRoot();
const networkModuleRepository = createNetworkModuleRepository({ networkModules });
const getNetworkConfig = createGetNetworkConfig({ networkModuleRepository });
const findNetworkSymbolForProtocol = createFindNetworkSymbolForProtocol({
    getNetworkConfig,
    networkModuleRepository,
});
const addressValidator = createAddressValidator({ networkModuleRepository });

export const extraDependenciesDesktopMock: ExtraDependenciesSuiteMock = {
    ...extraDependenciesCommonMock,
    ...extraDependencies,
    services: {
        ...extraDependenciesCommonMock.services,
        networkModuleRepository,
        getNetworkConfig,
        findNetworkSymbolForProtocol,
        addressValidator,
        analytics: mockDesktopAnalytics(),
        suiteRouterHistory: {
            getLocation: () => ({
                pathname: '/mocked_path',
                hash: '#mocked_hash',
                search: '?mocked_search',
            }),
            navigate: (to, state) => console.warn(`Mock navigating to ${to} with state`, state),
            listen: (_: unknown) => () => {},
        },
        migrateLegacyLabelsToSuiteSync: () => Promise.resolve(ok({ changed: 0, skipped: 0 })),
        // No inbox ever opens here, so nothing reaches a nostr relay.
        contactsMessaging: {
            start: () => {
                throw new Error('Contacts messaging is not available in the mock');
            },
            get: () => undefined,
            stop: () => {},
        },
    },
};
