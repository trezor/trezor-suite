import {
    type BuyCryptoPaymentMethod,
    type BuyTradeQuoteRequest,
    type CryptoId,
    type FiatCurrencyCode,
} from 'invity-api';

import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { mockGetHttpReceiverAddress } from '@suite/desktop-app-api/mocks';
import { gotoThunk } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type BuyCatalog,
    type TradingCountryCode,
    buyFormActions,
    type buyThunks,
    getBuyTradeFromQuote,
    selectTradingActiveSection,
    tradeApi,
    tradingBuyActions,
    tradingFormsReducer,
    initialState as tradingInitialState,
    tradingThunks,
} from '@suite-common/trading';
import {
    mockBuyQuote,
    mockTradingInfoCatalog,
    mockTradingQueryClient,
} from '@suite-common/trading/mocks';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type ContinueBuyFormThunkDeps,
    type ContinueBuyFormThunkState,
    continueBuyFormThunk,
} from './continueBuyFormThunk';
import { submitRequestForm } from '../../../utils/submitRequestForm';
import {
    selectBuyFormReceiveAccount,
    selectBuyFormReceiveAddress,
} from '../state/buyFormReceiveSelectors';

const RECEIVE_ACCOUNT: Account = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    descriptor: asAccountDescriptor('0xReceiveAccount'),
});
const RECEIVE_ADDRESS = '0xReceiveAddress';
const RECEIVE_EXTRA_FIELD = '123';

type SelectQuoteArgs = Parameters<typeof buyThunks.selectQuoteThunk>[0];
type LoginForm = NonNullable<Parameters<SelectQuoteArgs['loginRequest']>[0]>;

const mockSelectQuoteThunk = jest.fn((args: SelectQuoteArgs) =>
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
    selectTradingActiveSection: jest.fn(),
    selectBuyFormReceiveExtraField: () => RECEIVE_EXTRA_FIELD,
    buyThunks: {
        ...jest.requireActual('@suite-common/trading').buyThunks,
        selectQuoteThunk: (args: SelectQuoteArgs) => mockSelectQuoteThunk(args),
    },
}));

const getSelectQuoteArgs = () => {
    const [args] = mockSelectQuoteThunk.mock.lastCall ?? [];

    if (!args) {
        throw new Error('selectQuoteThunk was not called');
    }

    return args;
};

jest.mock('../../../utils/submitRequestForm', () => ({
    submitRequestForm: jest.fn(),
}));

jest.mock('../state/buyFormReceiveSelectors', () => ({
    selectBuyFormReceiveAccount: jest.fn(),
    selectBuyFormReceiveAddress: jest.fn(),
}));

const ACCOUNT: Account = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    descriptor: asAccountDescriptor('0xAccount'),
});

const QUOTE = mockBuyQuote({
    exchange: 'testExchange',
    receiveCurrency: 'ethereum' as CryptoId,
});

const LOGIN_QUOTE = mockBuyQuote({
    exchange: 'testExchange',
    receiveCurrency: 'ethereum' as CryptoId,
    quoteId: undefined,
});

const LOGIN_FORM: LoginForm = {
    formMethod: 'POST',
    formAction: 'https://provider.example/login',
    fields: { session: 'abc' },
};

const DEFAULT_QUOTES_REQUEST: BuyTradeQuoteRequest = {
    wantCrypto: false,
    fiatCurrency: 'EUR',
    fiatStringAmount: '100',
    receiveCurrency: 'ethereum' as CryptoId,
    country: 'CZ',
    paymentMethod: 'bankTransfer',
};

const BUY_CATALOG: BuyCatalog = {
    buyInfo: {
        country: 'CZ' as TradingCountryCode,
        providers: [],
        defaultAmountsOfFiatCurrencies: new Map(),
    },
    providerInfos: {
        testExchange: {
            name: 'testExchange',
            logo: 'testExchange',
            companyName: 'Test Exchange',
            isActive: true,
            tradedCoins: ['ethereum' as CryptoId],
            paymentMethods: ['creditCard' as BuyCryptoPaymentMethod],
            tradedFiatCurrencies: ['eur' as FiatCurrencyCode],
            supportedCountries: ['CZ'],
            supportedSubdivisions: {},
        },
    },
    supportedFiatCurrencies: new Set(['eur' as FiatCurrencyCode]),
    supportedCryptoCurrencies: new Set(['ethereum' as CryptoId]),
};

type BuildStateParams = {
    hasQuotesRequest?: boolean;
    tradingAccountKey?: AccountKey;
};

const buildState = ({ hasQuotesRequest = true, tradingAccountKey }: BuildStateParams = {}) => ({
    device: { selectedDevice: { state: { staticSessionId: '1stTestnetAddress@device_id:0' } } },
    tokenDefinitions: {},
    tradingForms: [
        buyFormActions.opened(),
        buyFormActions.quotesRequestDebounced(
            hasQuotesRequest
                ? { request: DEFAULT_QUOTES_REQUEST, receiveAccountKey: undefined }
                : undefined,
        ),
    ].reduce(tradingFormsReducer, undefined),
    wallet: {
        accounts: [ACCOUNT],
        trading: {
            ...tradingInitialState,
            buy: {
                ...tradingInitialState.buy,
                tradingAccountKey,
            },
        },
    },
});

const initStore = (report: jest.Mock, preloadedState: ReturnType<typeof buildState>) =>
    createTestCompositionRoot<ContinueBuyFormThunkDeps, ContinueBuyFormThunkState>({
        preloadedState,
        reducer: (state, action) => {
            if (!state) throw new Error('Expected preloaded Buy state');

            return { ...state, tradingForms: tradingFormsReducer(state.tradingForms, action) };
        },
        services: () => ({
            desktopApi: { getHttpReceiverAddress: mockGetHttpReceiverAddress() },
            analytics: mockDesktopAnalytics(report),
            suiteRouterHistory: mockSuiteRouterHistory(),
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
                buyCatalog: BUY_CATALOG,
            }),
        }),
    }).services.store;

describe('continueBuyFormThunk', () => {
    beforeEach(() => {
        jest.mocked(selectTradingActiveSection).mockReturnValue('buy');
        jest.mocked(selectBuyFormReceiveAccount).mockReturnValue(RECEIVE_ACCOUNT);
        jest.mocked(selectBuyFormReceiveAddress).mockReturnValue(RECEIVE_ADDRESS);
    });

    afterEach(() => {
        jest.restoreAllMocks();
        jest.clearAllMocks();
    });

    it('reports analytics derived from the debounced request and selects the quote', async () => {
        const report = jest.fn();
        const store = initStore(report, buildState());

        await store.dispatch(continueBuyFormThunk({ quote: QUOTE }));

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
            expect.objectContaining({
                quote: getBuyTradeFromQuote(QUOTE),
                quotesRequest: DEFAULT_QUOTES_REQUEST,
            }),
        );
    });

    it('goes to the confirm screen when the quote is selected', async () => {
        const store = initStore(jest.fn(), buildState());

        await store.dispatch(continueBuyFormThunk({ quote: QUOTE }));
        getSelectQuoteArgs().nextStep();

        expect(store.getActions()).toContainEqual(
            expect.objectContaining({
                type: gotoThunk.pending.type,
                meta: expect.objectContaining({
                    arg: { routeName: 'wallet-trading-buy-confirm' },
                }),
            }),
        );
    });

    it('submits the provider login form in the same window by default', async () => {
        jest.spyOn(tradeApi, 'setApiKey').mockImplementation(() => {});
        const store = initStore(jest.fn(), buildState());

        await store.dispatch(continueBuyFormThunk({ quote: LOGIN_QUOTE }));
        getSelectQuoteArgs().loginRequest(LOGIN_FORM);

        const actions = store.getActions();
        const keyIndex = actions.findIndex(action =>
            tradingThunks.setTradeApiKeyThunk.pending.match(action),
        );
        expect(actions[keyIndex]).toMatchObject({ meta: { arg: { account: RECEIVE_ACCOUNT } } });
        expect(keyIndex).toBeLessThan(
            actions.findIndex(action => action.type === '@test/buy-select-quote'),
        );
        expect(submitRequestForm).toHaveBeenCalledWith(
            expect.anything(),
            'POST',
            'https://provider.example/login',
            '_self',
            { session: 'abc' },
        );
    });

    it.each(['closed', 'sell'])(
        'skips provider login when Buy becomes inactive (%s) while preparing the return URL',
        async reason => {
            const setApiKey = jest.spyOn(tradeApi, 'setApiKey').mockImplementation(() => {});
            const store = initStore(jest.fn(), buildState());

            const pending = store.dispatch(continueBuyFormThunk({ quote: LOGIN_QUOTE }));
            if (reason === 'closed') {
                store.dispatch(buyFormActions.closed());
            } else {
                jest.mocked(selectTradingActiveSection).mockReturnValue('sell');
            }
            await pending.unwrap();

            expect(setApiKey).not.toHaveBeenCalled();
            expect(mockSelectQuoteThunk).not.toHaveBeenCalled();
        },
    );

    it.each([
        { flow: 'quote', quote: QUOTE },
        { flow: 'login', quote: LOGIN_QUOTE },
    ])(
        'ignores a pending $flow when Buy is reopened while preparing the return URL',
        async ({ quote }) => {
            const setApiKey = jest.spyOn(tradeApi, 'setApiKey').mockImplementation(() => {});
            const store = initStore(jest.fn(), buildState());

            const pending = store.dispatch(continueBuyFormThunk({ quote }));
            store.dispatch(buyFormActions.closed());
            store.dispatch(buyFormActions.opened());
            await pending.unwrap();

            expect(setApiKey).not.toHaveBeenCalled();
            expect(mockSelectQuoteThunk).not.toHaveBeenCalled();
        },
    );

    it('keeps the request of the quote when the form requests new quotes while preparing the return URL', async () => {
        const store = initStore(jest.fn(), buildState());

        const pending = store.dispatch(continueBuyFormThunk({ quote: QUOTE }));
        store.dispatch(
            buyFormActions.quotesRequestDebounced({
                request: { ...DEFAULT_QUOTES_REQUEST, fiatStringAmount: '200' },
                receiveAccountKey: undefined,
            }),
        );
        await pending.unwrap();

        expect(getSelectQuoteArgs().quotesRequest).toEqual(DEFAULT_QUOTES_REQUEST);
    });

    it('ignores a login request without a provider form', async () => {
        const store = initStore(jest.fn(), buildState());

        await store.dispatch(continueBuyFormThunk({ quote: QUOTE }));
        getSelectQuoteArgs().loginRequest(undefined);

        expect(submitRequestForm).not.toHaveBeenCalled();
    });

    it('ignores a repeated continue while the previous one is running', async () => {
        const store = initStore(jest.fn(), buildState());

        await Promise.all([
            store.dispatch(continueBuyFormThunk({ quote: QUOTE })),
            store.dispatch(continueBuyFormThunk({ quote: QUOTE })),
        ]);
        expect(mockSelectQuoteThunk).toHaveBeenCalledTimes(1);

        await store.dispatch(continueBuyFormThunk({ quote: QUOTE }));
        expect(mockSelectQuoteThunk).toHaveBeenCalledTimes(2);
    });

    it('stores the trading account and the receive selection when no trading account is set', async () => {
        const store = initStore(jest.fn(), buildState());

        await store.dispatch(continueBuyFormThunk({ quote: QUOTE }));

        expect(store.getActions()).toContainEqual(
            tradingBuyActions.setTradingAccountKey(ACCOUNT.key),
        );
        expect(getSelectQuoteArgs().saveSelectedQuote?.(getBuyTradeFromQuote(QUOTE))).toEqual(
            buyFormActions.quoteSelected({
                quote: QUOTE,
                receive: {
                    type: 'account',
                    accountKey: RECEIVE_ACCOUNT.key,
                    address: RECEIVE_ADDRESS,
                },
                request: DEFAULT_QUOTES_REQUEST,
            }),
        );
        expect(store.getActions()).not.toContainEqual(
            expect.objectContaining({ type: tradingBuyActions.setReceiveInfo.type }),
        );
    });

    it('keeps the external address and destination tag together with the quote', async () => {
        jest.mocked(selectBuyFormReceiveAccount).mockReturnValue(null);
        const store = initStore(jest.fn(), buildState());

        await store.dispatch(continueBuyFormThunk({ quote: QUOTE }));

        expect(getSelectQuoteArgs().saveSelectedQuote?.(getBuyTradeFromQuote(QUOTE))).toEqual(
            buyFormActions.quoteSelected({
                quote: QUOTE,
                receive: {
                    type: 'external',
                    address: RECEIVE_ADDRESS,
                    extraField: RECEIVE_EXTRA_FIELD,
                },
                request: DEFAULT_QUOTES_REQUEST,
            }),
        );
    });

    it('keeps the trading account that is already set', async () => {
        const store = initStore(
            jest.fn(),
            buildState({ tradingAccountKey: 'prefilled-account-key' as AccountKey }),
        );

        await store.dispatch(continueBuyFormThunk({ quote: QUOTE }));

        expect(store.getActions()).not.toContainEqual(
            expect.objectContaining({ type: tradingBuyActions.setTradingAccountKey.type }),
        );
        expect(mockSelectQuoteThunk).toHaveBeenCalledTimes(1);
    });

    it('does nothing without a receive address', async () => {
        jest.mocked(selectBuyFormReceiveAddress).mockReturnValue(undefined);
        const report = jest.fn();
        const store = initStore(report, buildState());

        await store.dispatch(continueBuyFormThunk({ quote: QUOTE }));

        expect(report).not.toHaveBeenCalled();
        expect(mockSelectQuoteThunk).not.toHaveBeenCalled();
        expect(store.getActions()).not.toContainEqual(
            expect.objectContaining({ type: tradingBuyActions.setReceiveInfo.type }),
        );
    });

    it('returns early without reporting analytics when the quotes request is missing', async () => {
        const report = jest.fn();
        const store = initStore(report, buildState({ hasQuotesRequest: false }));

        await store.dispatch(continueBuyFormThunk({ quote: QUOTE }));

        expect(report).not.toHaveBeenCalled();
        expect(mockSelectQuoteThunk).not.toHaveBeenCalled();
    });
});
