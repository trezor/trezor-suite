import { Provider } from 'react-redux';

import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import { type Coins, type CryptoId } from 'invity-api';
import { ThemeProvider } from 'styled-components';

import { IntlProviderForTests } from '@suite/intl';
import { suiteSettingsInitialState } from '@suite/settings';
import { MockedFormatterProvider } from '@suite-common/formatters/mocks';
import { QueryClientProvider } from '@suite-common/react-query';
import { type RequestedAmountShortfall } from '@suite-common/trading';
import { mockTradingInfoCatalog, mockTradingQueryClient } from '@suite-common/trading/mocks';
import { intermediaryTheme } from '@trezor/components';

import { RequestedAmountShortfallNote } from './RequestedAmountShortfallNote';

const BITCOIN_CRYPTO_ID = 'bitcoin' as CryptoId;

const coins = {
    bitcoin: {
        symbol: 'btc',
        name: 'Bitcoin',
        coingeckoId: 'bitcoin',
        services: { buy: true, sell: true, exchange: true },
    },
} satisfies Coins;

const renderNote = (shortfall: RequestedAmountShortfall) => {
    const store = configureStore({
        reducer: { suiteSettings: () => suiteSettingsInitialState },
    });
    const queryClient = mockTradingQueryClient({
        infoCatalog: mockTradingInfoCatalog({ coins }),
    });

    render(
        <QueryClientProvider client={queryClient}>
            <Provider store={store}>
                <ThemeProvider theme={{ ...intermediaryTheme.light, variant: 'light' }}>
                    <IntlProviderForTests>
                        <MockedFormatterProvider>
                            <RequestedAmountShortfallNote shortfall={shortfall} />
                        </MockedFormatterProvider>
                    </IntlProviderForTests>
                </ThemeProvider>
            </Provider>
        </QueryClientProvider>,
    );
};

describe('RequestedAmountShortfallNote', () => {
    it('shows the fiat shortfall in its currency', () => {
        renderNote({ shortfallRatio: 0.1, fiatShortfall: { amount: 10, currency: 'usd' } });

        expect(screen.getByTestId('@trading/quote/shortfall-note')).toHaveTextContent(
            '10.0% less to receive than requested ($10.00)',
        );
    });

    it('shows the crypto shortfall in its coin', () => {
        renderNote({
            shortfallRatio: 0.1,
            cryptoShortfall: { amount: '0.0002', cryptoId: BITCOIN_CRYPTO_ID },
        });

        expect(screen.getByTestId('@trading/quote/shortfall-note')).toHaveTextContent(
            '10.0% less to receive than requested (0.0002 BTC)',
        );
    });

    it('renders nothing when the shortfall has no amount', () => {
        renderNote({ shortfallRatio: 0.1 });

        expect(screen.queryByTestId('@trading/quote/shortfall-note')).not.toBeInTheDocument();
    });
});
