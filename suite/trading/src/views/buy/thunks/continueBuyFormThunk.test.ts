import {
    type BuyCryptoPaymentMethod,
    type BuyTrade,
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
    type TradingBuyCatalog,
    type TradingCountryCode,
    type buyThunks,
    selectBuyFormQuote,
    tradingBuyActions,
    initialState as tradingInitialState,
} from '@suite-common/trading';
import { mockTradingInfoCatalog, mockTradingQueryClient } from '@suite-common/trading/mocks';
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
import { selectBuyFormIsSubmittable } from '../state/buyFormReceiveSelectors';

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
    selectBuyFormQuote: jest.fn(),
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
    selectBuyFormIsSubmittable: jest.fn(),
    selectBuyFormReceiveAccount: () => RECEIVE_ACCOUNT,
    selectBuyFormReceiveAddress: () => RECEIVE_ADDRESS,
}));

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

const BUY_CATALOG: TradingBuyCatalog = {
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
    wallet: {
        accounts: [ACCOUNT],
        trading: {
            ...tradingInitialState,
            buy: {
                ...tradingInitialState.buy,
                tradingAccountKey,
                quotesRequest: hasQuotesRequest ? DEFAULT_QUOTES_REQUEST : undefined,
            },
        },
    },
});

const initStore = (report: jest.Mock, preloadedState: ReturnType<typeof buildState>) =>
    createTestCompositionRoot<ContinueBuyFormThunkDeps, ContinueBuyFormThunkState>({
        preloadedState,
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
        jest.mocked(selectBuyFormQuote).mockReturnValue(QUOTE);
        jest.mocked(selectBuyFormIsSubmittable).mockReturnValue(true);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('reports analytics derived from the redux quotesRequest and selects the quote', async () => {
        const report = jest.fn();
        const store = initStore(report, buildState());

        await store.dispatch(continueBuyFormThunk());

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

    it('goes to the confirm screen when the quote is selected', async () => {
        const store = initStore(jest.fn(), buildState());

        await store.dispatch(continueBuyFormThunk());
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
        const store = initStore(jest.fn(), buildState());

        await store.dispatch(continueBuyFormThunk());
        getSelectQuoteArgs().loginRequest(LOGIN_FORM);

        expect(submitRequestForm).toHaveBeenCalledWith(
            expect.anything(),
            'POST',
            'https://provider.example/login',
            '_self',
            { session: 'abc' },
        );
    });

    it('ignores a login request without a provider form', async () => {
        const store = initStore(jest.fn(), buildState());

        await store.dispatch(continueBuyFormThunk());
        getSelectQuoteArgs().loginRequest(undefined);

        expect(submitRequestForm).not.toHaveBeenCalled();
    });

    it('ignores a repeated continue while the previous one is running', async () => {
        const store = initStore(jest.fn(), buildState());

        await Promise.all([
            store.dispatch(continueBuyFormThunk()),
            store.dispatch(continueBuyFormThunk()),
        ]);
        expect(mockSelectQuoteThunk).toHaveBeenCalledTimes(1);

        await store.dispatch(continueBuyFormThunk());
        expect(mockSelectQuoteThunk).toHaveBeenCalledTimes(2);
    });

    it('stores the trading account and the receive selection when no trading account is set', async () => {
        const store = initStore(jest.fn(), buildState());

        await store.dispatch(continueBuyFormThunk());

        expect(store.getActions()).toContainEqual(
            tradingBuyActions.setTradingAccountKey(ACCOUNT.key),
        );
        expect(store.getActions()).toEqual(
            expect.arrayContaining([
                tradingBuyActions.setReceiveAccountKey(RECEIVE_ACCOUNT.key),
                tradingBuyActions.setReceiveAddress(RECEIVE_ADDRESS),
                tradingBuyActions.setExtraField(RECEIVE_EXTRA_FIELD),
            ]),
        );
    });

    it('keeps the trading account that is already set', async () => {
        const store = initStore(
            jest.fn(),
            buildState({ tradingAccountKey: 'prefilled-account-key' as AccountKey }),
        );

        await store.dispatch(continueBuyFormThunk());

        expect(store.getActions()).not.toContainEqual(
            expect.objectContaining({ type: tradingBuyActions.setTradingAccountKey.type }),
        );
        expect(mockSelectQuoteThunk).toHaveBeenCalledTimes(1);
    });

    it('does nothing when the form is not submittable', async () => {
        jest.mocked(selectBuyFormIsSubmittable).mockReturnValue(false);
        const report = jest.fn();
        const store = initStore(report, buildState());

        await store.dispatch(continueBuyFormThunk());

        expect(report).not.toHaveBeenCalled();
        expect(mockSelectQuoteThunk).not.toHaveBeenCalled();
        expect(store.getActions()).not.toContainEqual(
            expect.objectContaining({ type: tradingBuyActions.setReceiveAddress.type }),
        );
    });

    it('returns early without reporting analytics when the quotes request is missing', async () => {
        const report = jest.fn();
        const store = initStore(report, buildState({ hasQuotesRequest: false }));

        await store.dispatch(continueBuyFormThunk());

        expect(report).not.toHaveBeenCalled();
        expect(mockSelectQuoteThunk).not.toHaveBeenCalled();
    });
});
