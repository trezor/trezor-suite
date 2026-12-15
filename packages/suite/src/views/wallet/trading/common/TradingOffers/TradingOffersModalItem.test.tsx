import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';
import { type BuyTrade, type BuyTradeQuoteRequest, type CryptoId } from 'invity-api';

import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type RequestedAmountShortfall,
    initialState as tradingInitialState,
} from '@suite-common/trading';
import { mockTradingInfoCatalog, mockTradingQueryClient } from '@suite-common/trading/mocks';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { TradingOffersModalItem } from './TradingOffersModalItem';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../mocks/mockInitialAppState';

const mockUseTradingFormContext = jest.fn();

jest.mock('#src/hooks/wallet/trading/form/useTradingCommonForm', () => ({
    useTradingFormContext: () => mockUseTradingFormContext(),
}));

const BITCOIN_CRYPTO_ID = 'bitcoin' as CryptoId;

const quote = {
    exchange: 'banxa',
    fiatCurrency: 'USD',
    fiatStringAmount: '90',
    receiveCurrency: BITCOIN_CRYPTO_ID,
    receiveStringAmount: '0.0018',
    orderId: 'order-id-buy',
} satisfies BuyTrade;

const quotesRequest = {
    wantCrypto: false,
    fiatStringAmount: '100',
    fiatCurrency: 'USD',
    receiveCurrency: BITCOIN_CRYPTO_ID,
} satisfies BuyTradeQuoteRequest;

const renderItem = (shortfall: RequestedAmountShortfall | null) => {
    mockUseTradingFormContext.mockReturnValue({
        type: 'buy',
        form: { state: { isFormLoading: false } },
        getQuoteShortfall: () => shortfall,
    });

    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: {
            ...mockInitialAppState,
            wallet: {
                ...mockInitialAppState.wallet,
                trading: {
                    ...tradingInitialState,
                    buy: { ...tradingInitialState.buy, quotesRequest },
                },
            },
        } satisfies MockSuiteState,
    });

    renderWithProviders(services, <TradingOffersModalItem quote={quote} onSelect={jest.fn()} />, {
        queryClient: mockTradingQueryClient({
            infoCatalog: mockTradingInfoCatalog(),
            buyCatalog: {
                buyInfo: {
                    country: 'CZ',
                    providers: [],
                    defaultAmountsOfFiatCurrencies: new Map(),
                },
                providerInfos: {},
                supportedFiatCurrencies: new Set(),
                supportedCryptoCurrencies: new Set(),
            },
        }),
    });
};

describe('TradingOffersModalItem', () => {
    it('shows the shortfall note when the form reports a shortfall for the quote', () => {
        renderItem({ shortfallRatio: 0.1, fiatShortfall: { amount: 10, currency: 'usd' } });

        expect(screen.getByTestId('@trading/quote/shortfall-note')).toHaveTextContent(
            '10.0% less to receive than requested ($10.00)',
        );
    });

    it('renders no shortfall note when the quote matches the request', () => {
        renderItem(null);

        expect(screen.getByTestId('@trading/offers/quote')).toBeInTheDocument();
        expect(screen.queryByTestId('@trading/quote/shortfall-note')).not.toBeInTheDocument();
    });
});
