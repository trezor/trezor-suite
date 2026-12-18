import { type BuyTrade, type CryptoId } from 'invity-api';

import { fiatRatesInitialState, initialWalletSettingsState } from '@suite-common/wallet-core';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { PROTO } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type BuyFormAssetSelectorState,
    type BuyFormSelectorState,
    selectBuyFormAmount,
    selectBuyFormAmountError,
    selectBuyFormBaseCurrencyAmount,
    selectBuyFormCryptoAmount,
    selectBuyFormCryptoId,
    selectBuyFormIsAmountInSats,
    selectBuyFormOfferQuotes,
    selectBuyFormQuotesRequest,
    selectBuyFormReceiveExtraField,
    selectSelectedBuyQuote,
    selectSelectedBuyReceiveAddress,
    selectSubmittedBuyReceiveExtraField,
} from './buyFormSelectors';
import { type BuyFormAmountInput, buyFormActions, buyFormReducer } from './buyFormSlice';
import { initialState as tradingInitialState } from '../../reducers/tradingCommonReducer';
import { selectTradingFormCryptoId } from '../../selectors/tradingSelectors';

jest.mock('../../selectors/tradingSelectors', () => ({
    ...jest.requireActual('../../selectors/tradingSelectors'),
    selectTradingFormCryptoId: jest.fn(),
}));

const bitcoin = 'bitcoin' as CryptoId;
const ethereum = 'ethereum' as CryptoId;
const solana = 'solana' as CryptoId;
const bitcoinRate = 100_000;

type StateParams = {
    amount?: string;
    amountInput?: BuyFormAmountInput;
    cryptoId?: CryptoId;
    quotes?: BuyTrade[];
};

const createState = ({
    amount = '',
    amountInput = 'crypto',
    cryptoId = bitcoin,
    quotes = [],
}: StateParams = {}) =>
    ({
        tradingForms: {
            buy: [
                buyFormActions.opened(),
                buyFormActions.assetChanged({ cryptoId, cryptoDecimals: 8 }),
                buyFormActions.amountChanged({ amount, amountInput }),
            ].reduce(buyFormReducer, undefined),
        },
        wallet: {
            trading: {
                ...tradingInitialState,
                buy: {
                    ...tradingInitialState.buy,
                    amountLimits: { currency: 'btc', minCrypto: '0.0002', maxCrypto: '0.5' },
                    quotes,
                },
            },
            settings: {
                ...initialWalletSettingsState,
                bitcoinAmountUnit: PROTO.AmountUnit.SATOSHI,
            },
            fiat: {
                ...fiatRatesInitialState,
                current: {
                    [getFiatRateKey(asNetworkSymbol('btc'), 'usd')]: {
                        rate: bitcoinRate,
                        usdRate: bitcoinRate,
                        isLoading: false,
                        error: null,
                    },
                },
            },
        },
    }) as unknown as BuyFormSelectorState;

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

describe('selectSelectedBuyQuote', () => {
    const quote: BuyTrade = {
        exchange: 'provider',
        paymentMethod: 'creditCard',
        paymentMethodName: 'Credit card',
        rate: 100_000,
    };

    it('tracks refreshed offers until Continue, then keeps the selection until reopening', () => {
        const state = createState({ amount: '150', quotes: [quote] });
        const refreshed = { ...quote, rate: 110_000 };
        const updated = { ...state, wallet: createState({ quotes: [refreshed] }).wallet };

        expect(selectSelectedBuyQuote(state)).toEqual(quote);
        expect(selectSelectedBuyQuote(updated)).toEqual(refreshed);

        const selected = buyFormReducer(
            updated.tradingForms.buy,
            buyFormActions.quoteSelected({
                quote: refreshed,
                receive: { type: 'external', address: 'selected-address' },
            }),
        );
        const closed = buyFormReducer(selected, buyFormActions.closed());
        expect(selectSelectedBuyReceiveAddress({ tradingForms: { buy: closed } })).toBe(
            'selected-address',
        );
        expect(selectSelectedBuyQuote({ ...state, tradingForms: { buy: closed } })).toEqual(
            refreshed,
        );

        const reopened = buyFormReducer(closed, buyFormActions.opened());
        expect(selectSelectedBuyQuote({ ...state, tradingForms: { buy: reopened } })).toEqual(
            quote,
        );
    });

    it('reads the confirmed destination tag until returning to the editable form', () => {
        const draft = buyFormReducer(
            buyFormReducer(undefined, buyFormActions.opened()),
            buyFormActions.externalReceiveAddressChanged({ address: 'draft', extraField: '123' }),
        );
        const buy = buyFormReducer(
            draft,
            buyFormActions.quoteSelected({
                quote,
                receive: { type: 'external', address: 'confirmed', extraField: '456' },
            }),
        );
        expect(selectSelectedBuyReceiveAddress({ tradingForms: { buy } })).toBe('confirmed');
        expect(selectBuyFormReceiveExtraField({ tradingForms: { buy } })).toBe('123');
        expect(selectSubmittedBuyReceiveExtraField({ tradingForms: { buy } })).toBe('456');

        const reopened = buyFormReducer(buy, buyFormActions.opened());
        const reopenedState = { tradingForms: { buy: reopened } };

        expect(selectBuyFormReceiveExtraField(reopenedState)).toBe('123');
        expect(selectSubmittedBuyReceiveExtraField(reopenedState)).toBeUndefined();
    });

    it('uses the first available offer until the chosen provider returns with a new quote', () => {
        const other = { ...quote, exchange: 'other' };
        const state = createState({ amount: '150', quotes: [other, quote] });
        expect(selectSelectedBuyQuote(state)).toBe(other);

        const buy = buyFormReducer(
            state.tradingForms.buy,
            buyFormActions.providerChanged({ provider: 'provider' }),
        );

        expect(selectSelectedBuyQuote({ ...state, tradingForms: { buy } })).toEqual(quote);
        const refreshed = createState({ amount: '150', quotes: [other] });
        expect(selectSelectedBuyQuote({ ...refreshed, tradingForms: { buy } })).toEqual(other);

        const updatedQuote = { ...quote, rate: 110_000 };
        const restored = createState({ amount: '150', quotes: [other, updatedQuote] });
        expect(selectSelectedBuyQuote({ ...restored, tradingForms: { buy } })).toEqual(
            updatedQuote,
        );
    });

    it('shows the same first offer that Continue selects for a preferred provider', () => {
        const other = { ...quote, exchange: 'other' };
        const state = createState({
            amount: '150',
            quotes: [other, quote, { ...quote, rate: 110_000 }],
        });
        const buy = buyFormReducer(
            state.tradingForms.buy,
            buyFormActions.providerChanged({ provider: 'provider' }),
        );
        const selected = { ...state, tradingForms: { buy } };

        expect(selectBuyFormOfferQuotes(selected)).toEqual([other, quote]);
        expect(selectSelectedBuyQuote(selected)).toBe(quote);
    });

    it('builds the next request from the input, not the previous offer', () => {
        const quotes = [{ ...quote, fiatStringAmount: '99', receiveStringAmount: '0.002' }];
        const fiat = createState({
            amount: '150',
            amountInput: 'fiat',
            cryptoId: ethereum,
            quotes,
        });
        const crypto = createState({ amount: '150000', amountInput: 'crypto', quotes });

        const fiatRequest = selectBuyFormQuotesRequest(fiat, {
            buyInfo: undefined,
            receiveAddress: undefined,
            receiveCurrency: ethereum,
        });
        expect(fiatRequest).toMatchObject({
            wantCrypto: false,
            fiatStringAmount: '150',
            receiveCurrency: ethereum,
        });
        expect(fiatRequest).not.toHaveProperty('cryptoStringAmount');
        const cryptoRequest = selectBuyFormQuotesRequest(crypto, {
            buyInfo: undefined,
            receiveAddress: undefined,
            receiveCurrency: bitcoin,
        });
        expect(cryptoRequest).toMatchObject({ wantCrypto: true, cryptoStringAmount: '0.0015' });
        expect(cryptoRequest).not.toHaveProperty('fiatStringAmount');
    });

    it('does not send a request when a required subdivision cannot be resolved', () => {
        const state = createState({ amount: '150', amountInput: 'fiat' });
        const buy = buyFormReducer(
            state.tradingForms.buy,
            buyFormActions.countrySubdivisionChanged({
                country: 'US',
                countrySubdivision: 'invalid',
            }),
        );

        expect(
            selectBuyFormQuotesRequest(
                { ...state, tradingForms: { buy } },
                {
                    buyInfo: undefined,
                    receiveAddress: undefined,
                    receiveCurrency: bitcoin,
                },
            ),
        ).toBeUndefined();
    });

    it('ignores cached offers when the amount is cleared', () => {
        expect(
            selectSelectedBuyQuote(createState({ amount: '', quotes: [quote] })),
        ).toBeUndefined();
    });

    it('does not treat a cached offer as a submitted quote', () => {
        const state = createState({ amount: '150', quotes: [quote] });
        const buy = buyFormReducer(state.tradingForms.buy, buyFormActions.closed());

        expect(selectSelectedBuyQuote({ ...state, tradingForms: { buy } })).toBeUndefined();
    });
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
        expect(selectBuyFormIsAmountInSats(createState({ cryptoId: ethereum }))).toBe(false);
    });
});

describe('selectBuyFormAmountError', () => {
    it('accepts an amount in sats inside the limits', () => {
        expect(selectBuyFormAmountError(createState({ amount: '150000' }))).toBeUndefined();
    });

    it('rejects a fraction of a sat', () => {
        expect(selectBuyFormAmountError(createState({ amount: '150000.5' }))).toMatchObject({
            type: 'decimals',
            values: { decimals: 0 },
        });
    });
});

describe('selectBuyFormBaseCurrencyAmount', () => {
    it('values an amount in sats at its bitcoin value', () => {
        expect(selectBuyFormBaseCurrencyAmount(createState({ amount: '150000' }))).toBe('150');
    });
});

describe('selectBuyFormCryptoAmount', () => {
    it('shows the amount of the quote in whole sats', () => {
        const quote: BuyTrade = {
            exchange: 'provider',
            paymentMethod: 'creditCard',
            paymentMethodName: 'Credit card',
            rate: 100_000,
            fiatStringAmount: '150',
            receiveStringAmount: '0.001500009',
        };

        expect(
            selectBuyFormCryptoAmount(
                createState({ amount: '150', amountInput: 'fiat', quotes: [quote] }),
            ),
        ).toBe('150000');
    });
});

describe('selectBuyFormAmount', () => {
    it('converts a base currency amount to sats', () => {
        expect(
            selectBuyFormAmount(createState({ amount: '150', amountInput: 'base-currency' })),
        ).toBe('150000');
    });
});
