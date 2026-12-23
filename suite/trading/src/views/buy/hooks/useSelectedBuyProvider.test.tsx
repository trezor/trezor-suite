import {
    act,
    createTestCompositionRoot,
    renderHookWithStoreProvider,
} from '@suite-common/test-utils';
import {
    type TradingFormsState,
    buyFormActions,
    tradingBuyActions,
    tradingFormsReducer,
} from '@suite-common/trading';
import { mockBuyQuote } from '@suite-common/trading/mocks';

import { useSelectedBuyProvider } from './useSelectedBuyProvider';

it('is the provider of the submitted quote until it is cleared', () => {
    const { services } = createTestCompositionRoot<void, { tradingForms: TradingFormsState }>({
        reducer: { tradingForms: tradingFormsReducer },
    });
    const { result } = renderHookWithStoreProvider(useSelectedBuyProvider, { services });
    expect(result.current).toMatchObject({ name: '', termsUrl: undefined });

    act(() => {
        services.store.dispatch(
            buyFormActions.quoteSelected({
                quote: mockBuyQuote(),
                receive: { type: 'external', address: 'external' },
            }),
        );
    });
    expect(result.current).toMatchObject({
        name: 'Company',
        termsUrl: 'https://example.com/terms',
    });

    act(() => {
        services.store.dispatch(tradingBuyActions.clearQuotesAndParams());
    });
    expect(result.current).toMatchObject({ name: '', termsUrl: undefined });
});
