import { type Reducer } from '@reduxjs/toolkit';

import { type GotoThunkDeps, routerReducer } from '@suite/router';
import { createRouterStateMockForRoute, mockSuiteRouterHistory } from '@suite/router/mocks';
import { ExperimentId, messageSystemInitialState } from '@suite-common/message-system';
import {
    act,
    createTestCompositionRoot,
    renderHookWithStoreProvider,
} from '@suite-common/test-utils';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useNavigateToAccountTokens } from './useNavigateToAccountTokens';
import { type MockSuiteState, mockInitialAppState } from '../../../../../mocks/mockInitialAppState';

const ethAccount = mockWalletAccount({ symbol: asNetworkSymbol('eth') });

const ASSET_FIRST_HOME = {
    ...messageSystemInitialState,
    config: {
        version: 1,
        timestamp: '2026-01-01T00:00:00Z',
        sequence: 1,
        actions: [],
        experiments: [
            {
                conditions: [],
                experiment: {
                    id: ExperimentId.assetFirstHomeTable,
                    groups: [{ variant: 'B', percentage: 100 }],
                },
            },
        ],
    },
    validExperiments: [ExperimentId.assetFirstHomeTable],
    assignments: { [ExperimentId.assetFirstHomeTable]: { variant: 'B', percentage: 100 } },
} as MockSuiteState['messageSystem'];

const leaveUnwrapForm = (isAssetFirstHome: boolean) => {
    const initialState: MockSuiteState = {
        ...mockInitialAppState,
        messageSystem: isAssetFirstHome ? ASSET_FIRST_HOME : messageSystemInitialState,
        router: createRouterStateMockForRoute('earn-yield-unwrap'),
        wallet: { ...mockInitialAppState.wallet, accounts: [ethAccount] },
    };
    const reducer: Reducer<MockSuiteState> = (state = initialState, action) => ({
        ...state,
        router: routerReducer(state.router, action),
    });
    const { services } = createTestCompositionRoot<GotoThunkDeps, MockSuiteState>({
        preloadedState: initialState,
        reducer,
        services: () => ({ suiteRouterHistory: mockSuiteRouterHistory() }),
    });
    const { result } = renderHookWithStoreProvider(() => useNavigateToAccountTokens(ethAccount), {
        services,
    });

    act(() => result.current());

    return services.store.getState().router.route?.name;
};

describe('leaving the wrap and unwrap forms', () => {
    it('returns to the Tokens tab of the account', () => {
        expect(leaveUnwrapForm(false)).toBe('wallet-tokens');
    });

    it('returns to the account overview with the asset-first Home, which has no Tokens tab', () => {
        expect(leaveUnwrapForm(true)).toBe('wallet-index');
    });
});
