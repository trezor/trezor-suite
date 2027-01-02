import { usePreventRemove } from '@react-navigation/native';

import { getYieldSessionKey, yieldActions } from '@suite-common/wallet-core';
import { mockResolvedYieldFlowData, mockYieldSessionState } from '@suite-common/wallet-core/mocks';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import {
    createStoreFromPreloadedState,
    renderWithStoreProvider,
} from '@suite-native/test-utils-store';

import { YieldWithdrawCompleteScreen } from './YieldWithdrawCompleteScreen';

const mockFlowData = mockResolvedYieldFlowData();
const { flowKey } = mockFlowData;

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ getState: () => ({ routes: [] }), canGoBack: () => false }),
    useRoute: () => ({ params: {} }),
    usePreventRemove: jest.fn(),
}));
jest.mock('@suite-native/earn', () => ({ useYieldFlowData: () => mockFlowData }));
jest.mock('../../components/earn/EarnCompleteScreenContent', () => ({
    EarnCompleteScreenContent: () => null,
}));

it('disposes the finished withdrawal on system back', async () => {
    const session = mockYieldSessionState({ step: 'complete' });
    const store = createStoreFromPreloadedState({
        wallet: {
            settings: { localCurrency: 'usd', bitcoinAmountUnit: 0 },
            stablecoinYield: { withdraw: { [getYieldSessionKey(flowKey)]: session } },
        },
    });
    const dispatch = jest.spyOn(store, 'dispatch');
    const services = { analytics: mockNativeAnalytics(), store };
    await renderWithStoreProvider(<YieldWithdrawCompleteScreen />, { services });

    const [, onRemove] = jest.mocked(usePreventRemove).mock.lastCall ?? [];
    onRemove?.({ data: { action: { type: 'GO_BACK' } } });

    expect(dispatch).toHaveBeenCalledWith(
        yieldActions.disposeSession({ flowType: 'withdraw', flowKey }),
    );
});
