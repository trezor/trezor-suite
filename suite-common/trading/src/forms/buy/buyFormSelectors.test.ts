import { type UnknownAction } from '@reduxjs/toolkit';
import { type BuyTrade, type CryptoId } from 'invity-api';

import { fiatRatesInitialState, initialWalletSettingsState } from '@suite-common/wallet-core';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { PROTO } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { selectBuyFormOtcFiatAmount, selectBuyFormOtcFiatCurrency } from './buyFormOtcSelectors';
import {
    type BuyFormAssetSelectorState,
    type BuyFormBuyInfo,
    type BuyFormSelectorState,
    selectBuyFormAmount,
    selectBuyFormAmountError,
    selectBuyFormBaseCurrencyAmount,
    selectBuyFormCountry,
    selectBuyFormCountrySubdivision,
    selectBuyFormCryptoAmount,
    selectBuyFormCryptoId,
    selectBuyFormFiatAmount,
    selectBuyFormHasNoOffer,
    selectBuyFormIsAmountInSats,
    selectBuyFormIsAmountLoading,
    selectBuyFormIsQuoteReady,
    selectBuyFormIsSubdivisionMissing,
    selectBuyFormQuotesDraft,
    selectBuyFormQuotesRequestKey,
} from './buyFormSelectors';
import { type BuyFormAmountInput, buyFormActions, buyFormReducer } from './buyFormSlice';
import { initialState as tradingInitialState } from '../../reducers/tradingCommonReducer';
import { selectTradingFormCryptoId } from '../../selectors/tradingSelectors';
import { type TradingAmountLimitProps } from '../../types';

jest.mock('../../selectors/tradingSelectors', () => ({
    ...jest.requireActual('../../selectors/tradingSelectors'),
    selectTradingFormCryptoId: jest.fn(),
}));

const bitcoin = 'bitcoin' as CryptoId;
const ethereum = 'ethereum' as CryptoId;
const solana = 'solana' as CryptoId;
const bitcoinRate = 100_000;
const receiveAddress = 'receiveAddress';

const cryptoLimits: TradingAmountLimitProps = {
    currency: 'btc',
    minCrypto: '0.0002',
    maxCrypto: '0.5',
};
const fiatLimits: TradingAmountLimitProps = { currency: 'usd', minFiat: '20', maxFiat: '5000' };

type StateParams = {
    amount?: string;
    amountInput?: BuyFormAmountInput;
    cryptoId?: CryptoId;
    quotes?: BuyTrade[];
    formActions?: UnknownAction[];
    amountLimits?: TradingAmountLimitProps;
    bitcoinAmountUnit?: PROTO.AmountUnit;
    isFiatRateKnown?: boolean;
};

const createState = ({
    amount = '',
    amountInput = 'crypto',
    cryptoId = bitcoin,
    quotes = [],
    formActions = [],
    amountLimits = cryptoLimits,
    bitcoinAmountUnit = PROTO.AmountUnit.BITCOIN,
    isFiatRateKnown = true,
}: StateParams = {}) =>
    ({
        tradingForms: {
            buy: [
                buyFormActions.assetChanged({ cryptoId, cryptoDecimals: 8 }),
                buyFormActions.amountChanged({ amount, amountInput }),
                ...formActions,
            ].reduce(buyFormReducer, undefined),
        },
        wallet: {
            trading: {
                ...tradingInitialState,
                buy: { ...tradingInitialState.buy, amountLimits, quotes },
            },
            settings: { ...initialWalletSettingsState, bitcoinAmountUnit },
            fiat: {
                ...fiatRatesInitialState,
                current: isFiatRateKnown
                    ? {
                          [getFiatRateKey(asNetworkSymbol('btc'), 'usd')]: {
                              rate: bitcoinRate,
                              usdRate: bitcoinRate,
                              isLoading: false,
                              error: null,
                          },
                      }
                    : {},
            },
        },
    }) as unknown as BuyFormSelectorState;

const createSatsState = (params: StateParams = {}) =>
    createState({ bitcoinAmountUnit: PROTO.AmountUnit.SATOSHI, ...params });

const createOpenState = ({ formActions = [], ...params }: StateParams = {}) =>
    createState({
        amount: '0.01',
        ...params,
        formActions: [buyFormActions.opened(), ...formActions],
    });

const createQuote = (quote: Partial<BuyTrade> = {}): BuyTrade => ({
    exchange: 'provider',
    paymentMethod: 'creditCard',
    paymentMethodName: 'Credit card',
    rate: bitcoinRate,
    fiatStringAmount: '150',
    receiveStringAmount: '0.0015',
    ...quote,
});

const createBuyInfo = (buyInfo: Partial<BuyFormBuyInfo> = {}): BuyFormBuyInfo => ({
    country: 'CZ',
    providers: [],
    defaultAmountsOfFiatCurrencies: new Map(),
    ...buyInfo,
});

const createAssetState = (cryptoId?: CryptoId) =>
    ({
        tradingForms: {
            buy: cryptoId
                ? buyFormReducer(
                      undefined,
                      buyFormActions.assetChanged({ cryptoId, cryptoDecimals: 18 }),
                  )
                : buyFormReducer(undefined, buyFormActions.opened()),
        },
    }) as BuyFormAssetSelectorState;

afterEach(() => {
    jest.resetAllMocks();
});

describe('selectBuyFormCryptoId', () => {
    it('prefers the asset chosen in the form', () => {
        jest.mocked(selectTradingFormCryptoId).mockReturnValue(solana);

        expect(selectBuyFormCryptoId(createAssetState(ethereum))).toBe(ethereum);
    });

    it('falls back to the asset of the account the form starts from', () => {
        jest.mocked(selectTradingFormCryptoId).mockReturnValue(solana);

        expect(selectBuyFormCryptoId(createAssetState())).toBe(solana);
    });
});

describe('selectBuyFormIsAmountInSats', () => {
    it('is false for an asset without sats', () => {
        expect(selectBuyFormIsAmountInSats(createSatsState({ cryptoId: ethereum }))).toBe(false);
    });
});

describe('selectBuyFormAmountError', () => {
    it('accepts an amount in sats inside the limits', () => {
        expect(selectBuyFormAmountError(createSatsState({ amount: '150000' }))).toBeUndefined();
    });

    it('rejects a fraction of a sat', () => {
        expect(selectBuyFormAmountError(createSatsState({ amount: '150000.5' }))).toEqual({
            type: 'integer',
        });
    });

    it('rejects more decimals than the network has', () => {
        expect(selectBuyFormAmountError(createState({ amount: '0.123456789' }))).toEqual({
            type: 'decimals',
            decimals: 8,
        });
    });

    it.each([
        { amount: '19.99', error: { type: 'minFiat', amount: '20' } },
        { amount: '100.001', error: { type: 'decimals', decimals: 2 } },
    ])('rejects the fiat amount "$amount"', ({ amount, error }) => {
        expect(
            selectBuyFormAmountError(
                createState({ amount, amountInput: 'fiat', amountLimits: fiatLimits }),
            ),
        ).toEqual(error);
    });

    it('checks a base currency amount as the crypto amount it buys', () => {
        expect(
            selectBuyFormAmountError(createState({ amount: '10', amountInput: 'base-currency' })),
        ).toEqual({ type: 'minCrypto', amount: '0.0002' });
    });
});

describe('selectBuyFormBaseCurrencyAmount', () => {
    it('values an amount in sats at its bitcoin value', () => {
        expect(selectBuyFormBaseCurrencyAmount(createSatsState({ amount: '150000' }))).toBe('150');
    });

    it('values the crypto amount of the quote when the amount is typed in fiat', () => {
        expect(
            selectBuyFormBaseCurrencyAmount(
                createState({
                    amount: '140',
                    amountInput: 'fiat',
                    quotes: [createQuote()],
                    formActions: [buyFormActions.fiatCurrencyChanged({ fiatCurrency: 'eur' })],
                }),
            ),
        ).toBe('150');
    });

    it('is empty without a fiat rate', () => {
        expect(
            selectBuyFormBaseCurrencyAmount(
                createState({ amount: '0.0015', isFiatRateKnown: false }),
            ),
        ).toBe('');
    });
});

describe('selectBuyFormCryptoAmount', () => {
    it('shows the amount of the quote in whole sats', () => {
        const quote = createQuote({ receiveStringAmount: '0.001500009' });

        expect(
            selectBuyFormCryptoAmount(
                createSatsState({ amount: '150', amountInput: 'fiat', quotes: [quote] }),
            ),
        ).toBe('150000');
    });
});

describe('selectBuyFormFiatAmount', () => {
    it('shows the amount of the quote with two decimals', () => {
        const quote = createQuote({ fiatStringAmount: '150.5' });

        expect(selectBuyFormFiatAmount(createState({ amount: '0.0015', quotes: [quote] }))).toBe(
            '150.50',
        );
    });

    it('keeps the typed amount when a quote arrives', () => {
        const quote = createQuote({ fiatStringAmount: '149.97' });

        expect(
            selectBuyFormFiatAmount(
                createState({ amount: '150', amountInput: 'fiat', quotes: [quote] }),
            ),
        ).toBe('150');
    });
});

describe('selectBuyFormAmount', () => {
    it('converts a base currency amount to sats', () => {
        expect(
            selectBuyFormAmount(createSatsState({ amount: '150', amountInput: 'base-currency' })),
        ).toBe('150000');
    });

    it('is empty for a base currency amount without a fiat rate', () => {
        expect(
            selectBuyFormAmount(
                createState({
                    amount: '150',
                    amountInput: 'base-currency',
                    isFiatRateKnown: false,
                }),
            ),
        ).toBe('');
    });
});

describe('selectBuyFormIsAmountLoading', () => {
    const fetching = [buyFormActions.quotesFetchStarted()];

    it('is true only for the side the amount is not typed in', () => {
        const fiatState = createState({
            amount: '150',
            amountInput: 'fiat',
            formActions: fetching,
        });
        const cryptoState = createState({ amount: '0.0015', formActions: fetching });

        expect(selectBuyFormIsAmountLoading(fiatState, 'crypto')).toBe(true);
        expect(selectBuyFormIsAmountLoading(fiatState, 'fiat')).toBe(false);
        expect(selectBuyFormIsAmountLoading(cryptoState, 'fiat')).toBe(true);
    });

    it('is false for an empty amount', () => {
        const state = createState({ amountInput: 'fiat', formActions: fetching });

        expect(selectBuyFormIsAmountLoading(state, 'crypto')).toBe(false);
    });

    it('is false when no quotes are being fetched', () => {
        const state = createState({ amount: '150', amountInput: 'fiat' });

        expect(selectBuyFormIsAmountLoading(state, 'crypto')).toBe(false);
    });
});

describe('selectBuyFormCountry and selectBuyFormCountrySubdivision', () => {
    const buyInfo = createBuyInfo({ country: 'US', subdivision: 'TX' });

    it('take the country and subdivision of the catalog', () => {
        const state = createState();

        expect(selectBuyFormCountry(state, buyInfo)).toBe('US');
        expect(selectBuyFormCountrySubdivision(state, buyInfo)).toBe('TX');
        expect(selectBuyFormIsSubdivisionMissing(state, buyInfo)).toBe(false);
    });

    it('ignore the subdivision of the catalog once the user picks a country', () => {
        const state = createState({
            formActions: [buyFormActions.countryChanged({ country: 'US' })],
        });

        expect(selectBuyFormCountrySubdivision(state, buyInfo)).toBeUndefined();
        expect(selectBuyFormIsSubdivisionMissing(state, buyInfo)).toBe(true);
    });
});

describe('selectBuyFormQuotesRequestKey', () => {
    it.each([
        { reason: 'a closed form', state: createState({ amount: '0.01' }) },
        { reason: 'an empty amount', state: createOpenState({ amount: '' }) },
        { reason: 'an amount below the limit', state: createOpenState({ amount: '0.0001' }) },
        {
            reason: 'a country without its subdivision',
            state: createOpenState({
                formActions: [buyFormActions.countryChanged({ country: 'US' })],
            }),
        },
    ])('is undefined for $reason', ({ state }) => {
        expect(
            selectBuyFormQuotesRequestKey(state, createBuyInfo(), receiveAddress),
        ).toBeUndefined();
    });

    it.each([
        {
            change: 'the amount',
            formActions: [buyFormActions.amountChanged({ amount: '0.02', amountInput: 'crypto' })],
        },
        {
            change: 'the side the amount is typed in',
            formActions: [buyFormActions.amountChanged({ amount: '0.01', amountInput: 'fiat' })],
        },
        {
            change: 'the fiat currency',
            formActions: [buyFormActions.fiatCurrencyChanged({ fiatCurrency: 'eur' })],
        },
        {
            change: 'the asset',
            formActions: [buyFormActions.assetChanged({ cryptoId: ethereum, cryptoDecimals: 18 })],
        },
        {
            change: 'the country',
            formActions: [buyFormActions.countryChanged({ country: 'DE' })],
        },
    ])('changes with $change', ({ formActions }) => {
        const buyInfo = createBuyInfo();
        const key = selectBuyFormQuotesRequestKey(createOpenState(), buyInfo, receiveAddress);
        const changedKey = selectBuyFormQuotesRequestKey(
            createOpenState({ formActions }),
            buyInfo,
            receiveAddress,
        );

        expect(key).toBeDefined();
        expect(changedKey).toBeDefined();
        expect(changedKey).not.toBe(key);
    });

    it('changes with the subdivision', () => {
        const createSubdivisionState = (countrySubdivision: string) =>
            createOpenState({
                formActions: [
                    buyFormActions.countrySubdivisionChanged({ country: 'US', countrySubdivision }),
                ],
            });
        const buyInfo = createBuyInfo();
        const key = selectBuyFormQuotesRequestKey(
            createSubdivisionState('TX'),
            buyInfo,
            receiveAddress,
        );

        expect(key).toBeDefined();
        expect(
            selectBuyFormQuotesRequestKey(createSubdivisionState('NY'), buyInfo, receiveAddress),
        ).not.toBe(key);
    });

    it('changes with the receive address', () => {
        const state = createOpenState();
        const buyInfo = createBuyInfo();

        expect(selectBuyFormQuotesRequestKey(state, buyInfo, 'otherAddress')).not.toBe(
            selectBuyFormQuotesRequestKey(state, buyInfo, receiveAddress),
        );
    });
});

describe('selectBuyFormQuotesDraft', () => {
    it('carries a typed crypto amount without a fiat amount', () => {
        const state = createOpenState({ amount: '0.01' });

        expect(selectBuyFormQuotesDraft(state, createBuyInfo(), receiveAddress)).toMatchObject({
            cryptoInput: '0.01',
            fiatInput: undefined,
            amountInCrypto: true,
            currencySelect: { value: 'usd' },
            countrySelect: { value: 'CZ' },
            countrySubdivisionSelect: undefined,
            receiveAddress,
        });
    });

    it('carries a typed fiat amount without a crypto amount', () => {
        const state = createOpenState({
            amount: '150',
            amountInput: 'fiat',
            formActions: [
                buyFormActions.fiatCurrencyChanged({ fiatCurrency: 'eur' }),
                buyFormActions.countrySubdivisionChanged({
                    country: 'US',
                    countrySubdivision: 'TX',
                }),
            ],
        });

        expect(selectBuyFormQuotesDraft(state, createBuyInfo(), receiveAddress)).toMatchObject({
            fiatInput: '150',
            cryptoInput: undefined,
            amountInCrypto: false,
            currencySelect: { value: 'eur' },
            countrySelect: { value: 'US' },
            countrySubdivisionSelect: { value: 'TX' },
        });
    });

    it('is undefined for a closed form', () => {
        const state = createState({ amount: '0.01' });

        expect(selectBuyFormQuotesDraft(state, createBuyInfo(), receiveAddress)).toBeUndefined();
    });
});

describe('selectBuyFormIsQuoteReady and selectBuyFormHasNoOffer', () => {
    const quotes = [createQuote()];
    const formActions = [buyFormActions.quotesFetchStarted()];

    it.each([
        { scenario: 'a quote', params: { quotes }, isReady: true, hasNoOffer: false },
        { scenario: 'no quote', params: {}, isReady: false, hasNoOffer: true },
        {
            scenario: 'a quote being refetched',
            params: { quotes, formActions },
            isReady: false,
            hasNoOffer: false,
        },
        {
            scenario: 'no quote while fetching',
            params: { formActions },
            isReady: false,
            hasNoOffer: false,
        },
        {
            scenario: 'a quote for an amount that cannot be requested',
            params: { quotes, amount: '0' },
            isReady: false,
            hasNoOffer: false,
        },
        {
            scenario: 'no quote for an amount that cannot be requested',
            params: { amount: '0' },
            isReady: false,
            hasNoOffer: false,
        },
    ])('with $scenario', ({ params, isReady, hasNoOffer }) => {
        const state = createOpenState(params);
        const buyInfo = createBuyInfo();

        expect(selectBuyFormIsQuoteReady(state, buyInfo)).toBe(isReady);
        expect(selectBuyFormHasNoOffer(state, buyInfo)).toBe(hasNoOffer);
    });
});

describe('selectBuyFormOtcFiatAmount and selectBuyFormOtcFiatCurrency', () => {
    const euro = [buyFormActions.fiatCurrencyChanged({ fiatCurrency: 'eur' })];

    it('takes the typed amount in the fiat currency of the form', () => {
        const state = createState({ amount: '5000', amountInput: 'fiat', formActions: euro });

        expect(selectBuyFormOtcFiatAmount(state)).toBe('5000');
        expect(selectBuyFormOtcFiatCurrency(state)).toBe('eur');
    });

    it('takes the base currency value of an amount typed in crypto', () => {
        const state = createState({ amount: '0.0015', formActions: euro });

        expect(selectBuyFormOtcFiatAmount(state)).toBe('150');
        expect(selectBuyFormOtcFiatCurrency(state)).toBe('usd');
    });
});
