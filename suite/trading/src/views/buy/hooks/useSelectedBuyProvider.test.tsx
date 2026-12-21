import {
    act,
    createTestCompositionRoot,
    renderHookWithStoreProvider,
} from '@suite-common/test-utils';
import {
    type BuyFormRootState,
    buyFormActions,
    tradingBuyActions,
    tradingFormsReducer,
} from '@suite-common/trading';
import { mockBuyQuote, mockBuyRequest } from '@suite-common/trading/mocks';

import { useSelectedBuyProvider } from './useSelectedBuyProvider';

it('is the provider of the submitted quote until it is cleared', () => {
    const { services } = createTestCompositionRoot<void, BuyFormRootState>({
        reducer: { tradingForms: tradingFormsReducer },
    });
    const { result } = renderHookWithStoreProvider(useSelectedBuyProvider, { services });
    expect(result.current).toMatchObject({ name: '', termsUrl: undefined });

    act(() => {
        services.store.dispatch(
            buyFormActions.quoteSelected({
                quote: mockBuyQuote(),
                receive: { type: 'external', address: 'external' },
                request: mockBuyRequest,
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
