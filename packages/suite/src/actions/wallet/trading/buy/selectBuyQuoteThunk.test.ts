import {
    type BuyProviderInfo,
    type BuyTrade,
    type BuyTradeQuoteRequest,
    type CryptoId,
} from 'invity-api';

import { mockGetHttpReceiverAddress } from '@suite/desktop-app-api/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type TokenDefinitionsState } from '@suite-common/token-definitions';
import {
    type TradingBuyCatalog,
    getTradingBuyCatalogQueryOptions,
    initialState as tradingInitialState,
} from '@suite-common/trading';
import { mockTradingInfoCatalog, mockTradingQueryClient } from '@suite-common/trading/mocks';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import type { StaticSessionId } from '@trezor/connect';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type SelectBuyQuoteThunkDeps,
    type SelectBuyQuoteThunkState,
    selectBuyQuoteThunk,
} from './selectBuyQuoteThunk';

const mockSelectQuoteThunk = jest.fn((args: unknown) =>
    Object.assign(
        (dispatch: (action: { type: string }) => void) => {
            dispatch({ type: '@test/buy-select-quote' });

            return Promise.resolve();
        },
        { args },
    ),
);

jest.mock('@suite-common/trading', () => ({
    ...jest.requireActual('@suite-common/trading'),
    buyThunks: {
        ...jest.requireActual('@suite-common/trading').buyThunks,
        selectQuoteThunk: (args: unknown) => mockSelectQuoteThunk(args),
    },
}));

const DEVICE_STATE: StaticSessionId = '1stTestnetAddress@device_id:0';

type FixtureState = {
    device: { selectedDevice: { state: { staticSessionId: StaticSessionId } } };
    tokenDefinitions: Partial<TokenDefinitionsState>;
    wallet: {
        accounts: Account[];
        trading: {
            buy: {
                receiveAddress: string;
                quotesRequest?: BuyTradeQuoteRequest;
            };
        };
    };
};

const ACCOUNT: Account = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    descriptor: asAccountDescriptor('0xAccount'),
});

const QUOTE: BuyTrade = {
    exchange: 'testExchange',
    paymentMethod: 'creditCard',
    quoteId: 'quote-1',
    receiveCurrency: 'ethereum' as CryptoId,
};

const DEFAULT_QUOTES_REQUEST: BuyTradeQuoteRequest = {
    wantCrypto: false,
    fiatCurrency: 'EUR',
    fiatStringAmount: '100',
    receiveCurrency: 'ethereum' as CryptoId,
    country: 'CZ',
    paymentMethod: 'bankTransfer',
};

type BuildStateParams = { quotesRequest?: BuyTradeQuoteRequest };

const buildState = (
    { quotesRequest }: BuildStateParams = {
        quotesRequest: DEFAULT_QUOTES_REQUEST,
    },
): FixtureState => ({
    device: { selectedDevice: { state: { staticSessionId: DEVICE_STATE } } },
    tokenDefinitions: {},
    wallet: {
        accounts: [ACCOUNT],
        trading: {
            ...tradingInitialState,
            buy: {
                ...tradingInitialState.buy,
                receiveAddress: '0xReceiveAddress',
                quotesRequest,
            },
        },
    },
});

const BUY_CATALOG: TradingBuyCatalog = {
    buyInfo: { country: 'CZ', providers: [], defaultAmountsOfFiatCurrencies: new Map() },
    providerInfos: { testExchange: { companyName: 'Test Exchange' } as BuyProviderInfo },
    supportedCryptoCurrencies: new Set(),
    supportedFiatCurrencies: new Set(),
};

const initStore = (report: jest.Mock, preloadedState: FixtureState) => {
    const { store, queryClient } = createTestCompositionRoot<
        SelectBuyQuoteThunkDeps,
        SelectBuyQuoteThunkState
    >({
        preloadedState,
        services: () => ({
            queryClient: mockTradingQueryClient({
                infoCatalog: mockTradingInfoCatalog({
                    coins: {
                        ethereum: {
                            name: 'Ethereum',
                            symbol: 'eth',
                            coingeckoId: 'ethereum',
                            services: { buy: true, sell: true, exchange: true },
                        },
                    },
                }),
            }),
            desktopApi: { getHttpReceiverAddress: mockGetHttpReceiverAddress() },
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
        }),
    }).services;
    queryClient.setQueryData(getTradingBuyCatalogQueryOptions().queryKey, BUY_CATALOG);

    return store;
};

describe('selectBuyQuoteThunk', () => {
    beforeEach(() => {
        mockSelectQuoteThunk.mockClear();
    });

    it('reports analytics derived from the redux quotesRequest, not form values', async () => {
        const report = jest.fn();
        const store = initStore(report, buildState());

        await store.dispatch(selectBuyQuoteThunk({ quote: QUOTE }));

        expect(report).toHaveBeenCalledWith(
            expect.objectContaining({
                payload: expect.objectContaining({
                    action: 'continue',
                    step: 'buy-form',
                    cryptoLabel: 'Ethereum',
                    cryptoNetworkSymbol: 'eth',
                    cryptoContractAddress: undefined,
                    exchangeName: 'testExchange',
                    paymentMethod: 'creditCard',
                    countryOfResidence: 'CZ',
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
        const store = initStore(report, buildState({ quotesRequest: undefined }));

        await store.dispatch(selectBuyQuoteThunk({ quote: QUOTE }));

        expect(report).not.toHaveBeenCalled();
        expect(mockSelectQuoteThunk).not.toHaveBeenCalled();
    });
});
