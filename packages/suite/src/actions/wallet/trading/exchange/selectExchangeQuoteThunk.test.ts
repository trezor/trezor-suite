import {
    type CryptoId,
    type ExchangeProviderInfo,
    type ExchangeTrade,
    type ExchangeTradeQuoteRequest,
} from 'invity-api';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { type GotoThunkDeps } from '@suite/router';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type SelectExchangeQuoteThunkDeps as SelectCommonExchangeQuoteThunkDeps,
    initialState as tradingInitialState,
} from '@suite-common/trading';
import { mockTradingInfoCatalog, mockTradingQueryClient } from '@suite-common/trading/mocks';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import type { StaticSessionId } from '@trezor/connect';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import {
    type SelectExchangeQuoteThunkState,
    selectExchangeQuoteThunk,
} from './selectExchangeQuoteThunk';

const mockSelectQuoteThunk = jest.fn((args: unknown) =>
    Object.assign(
        (dispatch: (action: { type: string }) => void) => {
            dispatch({ type: '@test/exchange-select-quote' });

            return Promise.resolve();
        },
        { args },
    ),
);

jest.mock('@suite-common/trading', () => ({
    ...jest.requireActual('@suite-common/trading'),
    exchangeThunks: {
        ...jest.requireActual('@suite-common/trading').exchangeThunks,
        selectQuoteThunk: (args: unknown) => mockSelectQuoteThunk(args),
    },
}));

const DEVICE_STATE: StaticSessionId = '1stTestnetAddress@device_id:0';

type SelectExchangeQuoteThunkDeps = GotoThunkDeps &
    SelectCommonExchangeQuoteThunkDeps &
    WithServices<DesktopAnalyticsDep>;

const ACCOUNT: Account = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    descriptor: asAccountDescriptor('0xAccount'),
});

const QUOTE: ExchangeTrade = {
    exchange: 'testExchange',
    quoteId: 'quote-1',
    send: 'ethereum' as CryptoId,
    receive: 'bitcoin' as CryptoId,
    sendStringAmount: '1',
};

const DEFAULT_QUOTES_REQUEST: ExchangeTradeQuoteRequest = {
    send: 'ethereum' as CryptoId,
    receive: 'bitcoin' as CryptoId,
    sendStringAmount: '1',
};

type BuildStoreParams = { quotesRequest?: ExchangeTradeQuoteRequest };

const buildStore = (
    report: jest.Mock,
    { quotesRequest }: BuildStoreParams = {
        quotesRequest: DEFAULT_QUOTES_REQUEST,
    },
) =>
    createTestCompositionRoot<SelectExchangeQuoteThunkDeps, SelectExchangeQuoteThunkState>({
        preloadedState: {
            device: { selectedDevice: { state: { staticSessionId: DEVICE_STATE } } },
            tokenDefinitions: {},
            wallet: {
                accounts: [ACCOUNT],
                trading: {
                    ...tradingInitialState,
                    exchange: {
                        ...tradingInitialState.exchange,
                        quotesRequest,
                    },
                },
            },
        },
        services: () => ({
            analytics: mockAnalytics(report),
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
            queryClient: mockTradingQueryClient({
                infoCatalog: mockTradingInfoCatalog({
                    coins: {
                        ethereum: {
                            name: 'Ethereum',
                            symbol: 'eth',
                            coingeckoId: 'ethereum',
                            services: { buy: true, sell: true, exchange: true },
                        },
                        bitcoin: {
                            name: 'Bitcoin',
                            symbol: 'btc',
                            coingeckoId: 'bitcoin',
                            services: { buy: true, sell: true, exchange: true },
                        },
                    },
                }),
                exchangeCatalog: {
                    providerInfos: {
                        testExchange: { companyName: 'Test Exchange' } as ExchangeProviderInfo,
                    },
                    buyCryptoIds: new Set(),
                    sellCryptoIds: new Set(),
                },
            }),
        }),
    }).services.store;

describe('selectExchangeQuoteThunk', () => {
    beforeEach(() => {
        mockSelectQuoteThunk.mockClear();
    });

    it('reports analytics derived from the redux quotesRequest and the fraction button', async () => {
        const report = jest.fn();
        const store = buildStore(report);

        await store.dispatch(
            selectExchangeQuoteThunk({
                quote: QUOTE,
                exchangeType: 'CEX',
                rateType: 'fixed',
                fractionButton: 4,
            }),
        );

        expect(report).toHaveBeenCalledWith(
            expect.objectContaining({
                payload: expect.objectContaining({
                    action: 'continue',
                    step: 'exchange-form',
                    sendCryptoLabel: 'ETH',
                    sendCryptoNetworkSymbol: 'eth',
                    sendCryptoContractAddress: undefined,
                    receiveCryptoLabel: 'BTC',
                    receiveCryptoNetworkSymbol: 'btc',
                    receiveCryptoContractAddress: undefined,
                    exchangeType: 'CEX',
                    exchangeName: 'Test Exchange',
                    rateType: 'fixed',
                    fractionButton: '25%',
                }),
            }),
        );
        expect(mockSelectQuoteThunk).toHaveBeenCalledTimes(1);
        expect(mockSelectQuoteThunk).toHaveBeenCalledWith(
            expect.objectContaining({ quote: QUOTE }),
        );
    });

    it('returns early without reporting analytics when the quotes request is missing', async () => {
        const report = jest.fn();
        const store = buildStore(report, { quotesRequest: undefined });

        await store.dispatch(selectExchangeQuoteThunk({ quote: QUOTE }));

        expect(report).not.toHaveBeenCalled();
        expect(mockSelectQuoteThunk).not.toHaveBeenCalled();
    });
});
