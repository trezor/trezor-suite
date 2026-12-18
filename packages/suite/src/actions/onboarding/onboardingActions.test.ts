import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { modalReducer } from '@suite/modal';
import { type SuiteRouterHistoryDep, routerReducer } from '@suite/router';
import { suiteSettingsInitialState } from '@suite/settings';
import { deviceInitialState } from '@suite-common/device';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { persistentDeviceDataInitialState } from '@suite-common/persistent-device-data';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { tokenDefinitionsInitialState } from '@suite-common/token-definitions';
import { mockGetSupportedNetworks } from '@suite-common/wallet-config/mocks';
import {
    type StartDiscoveryThunkDeps,
    accountsInitialState,
    blockchainInitialState,
    discoveryInitialState,
    initialWalletSettingsState,
    stellarContractTokensInitialState,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import { asGetter } from '@trezor/dependency-injection';
import { type WithServices } from '@trezor/redux-utils';

import { type GoToNextStepThunkState } from '#src/actions/onboarding/onboardingActions';
import onboardingReducer from '#src/reducers/onboarding/onboardingReducer';

import { type OnboardingActionsFixture, fixtures } from './__fixtures__/onboardingActions';

type OnboardingActionsTestDeps = StartDiscoveryThunkDeps &
    WithServices<DesktopAnalyticsDep & SuiteRouterHistoryDep>;

const getInitialState = (
    custom?: OnboardingActionsFixture['initialState'],
): GoToNextStepThunkState => {
    const action = { type: 'test-init' };
    const onboarding = onboardingReducer(undefined, action);

    return {
        modal: modalReducer(undefined, action),
        router: routerReducer(undefined, action),
        suiteSettings: suiteSettingsInitialState,
        networks: mockNetworksState(mockGetSupportedNetworks()),
        persistentDeviceData: persistentDeviceDataInitialState,
        tokenDefinitions: tokenDefinitionsInitialState,
        wallet: {
            accounts: accountsInitialState,
            blockchain: blockchainInitialState,
            settings: initialWalletSettingsState,
            discovery: discoveryInitialState,
            stellarContractTokens: stellarContractTokensInitialState,
            transactions: transactionsInitialState,
        },
        notifications: [],
        onboarding: {
            ...onboarding,
            isActive: true,
            ...custom?.onboarding,
        },
        device: { ...deviceInitialState, ...custom?.device },
    };
};

const createStore = (initialState: GoToNextStepThunkState) =>
    createTestCompositionRoot<OnboardingActionsTestDeps, GoToNextStepThunkState>({
        extra: {
            thunks: {
                fetchAndSaveMetadata: jest.fn(() => () => undefined),
            },
        },
        reducer: (state = initialState, action) => ({
            ...state,
            onboarding: onboardingReducer(state.onboarding, action),
        }),
        preloadedState: initialState,
        services: () => ({
            analytics: mockDesktopAnalytics(),
            getTradedAccountKeys: asGetter(() => []),
            reportSecurityCheck: jest.fn(),
            suiteRouterHistory: {
                getLocation: jest.fn(),
                navigate: jest.fn(),
                replace: jest.fn(),
                back: jest.fn(() => false),
                forward: jest.fn(() => false),
                canGoBack: jest.fn(() => false),
                canGoForward: jest.fn(() => false),
                listen: jest.fn(() => jest.fn()),
            },
        }),
    }).services.store;

describe('Onboarding Actions', () => {
    fixtures.forEach(f => {
        it(f.description, () => {
            const store = createStore(getInitialState(f.initialState));
            store.dispatch(f.action());
            const stateAfter = store.getState().onboarding;
            if (f.expect.toMatchObject) {
                expect(stateAfter).toMatchObject(f.expect.toMatchObject);
            }
        });
    });
});
