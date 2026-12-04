import { act, renderHookWithStoreProvider } from '@suite-native/test-utils-store';
import { selectActiveTradingType } from '@suite-native/trading-state';

import { useTradingTabs } from './useTradingTabs';
import { createTradingTestStore } from '../../test-utils/tradingTestUtils';

const mockSetParams = jest.fn();

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ setParams: mockSetParams }),
}));

describe('useTradingTabs', () => {
    const renderUseTradingTabs = async () => {
        const store = createTradingTestStore({ tradeType: 'buy' });
        const { result } = await renderHookWithStoreProvider(() => useTradingTabs(), {
            services: { store },
        });

        return { store, result };
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('should sync the route trading type and drop the pending preselection', async () => {
        const { store, result } = await renderUseTradingTabs();

        await act(() => result.current.setActiveTab('exchange'));

        expect(selectActiveTradingType(store.getState())).toBe('exchange');
        expect(mockSetParams).toHaveBeenCalledWith({
            tradingType: 'exchange',
            selectedTradeableAssetCryptoId: undefined,
            selectedReceiveAccountKey: undefined,
        });
    });

    it('should keep the route trading type for the concierge tab', async () => {
        const { store, result } = await renderUseTradingTabs();

        await act(() => result.current.setActiveTab('concierge'));

        expect(selectActiveTradingType(store.getState())).toBe('concierge');
        expect(mockSetParams).toHaveBeenCalledWith({
            selectedTradeableAssetCryptoId: undefined,
            selectedReceiveAccountKey: undefined,
        });
    });
});
