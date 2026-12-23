import { type UnknownAction } from '@reduxjs/toolkit';
import { type CryptoId } from 'invity-api';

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
    selectBuyFormIsAmountInSats,
    selectBuyFormIsSubdivisionMissing,
    selectBuyFormQuotesRequest,
    selectBuyFormQuotesRequestKey,
    selectBuyFormReceiveExtraField,
    selectSelectedBuyReceiveAddress,
    selectSubmittedBuyQuote,
    selectSubmittedBuyReceiveExtraField,
} from './buyFormSelectors';
import { type BuyFormAmountInput, buyFormActions, buyFormReducer } from './buyFormSlice';
import { mockBuyQuote } from '../../../mocks';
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
    formActions?: UnknownAction[];
    amountLimits?: TradingAmountLimitProps;
    bitcoinAmountUnit?: PROTO.AmountUnit;
    isFiatRateKnown?: boolean;
};

const createState = ({
    amount = '',
    amountInput = 'crypto',
    cryptoId = bitcoin,
    formActions = [],
    amountLimits = cryptoLimits,
    bitcoinAmountUnit = PROTO.AmountUnit.BITCOIN,
    isFiatRateKnown = true,
}: StateParams = {}) =>
    ({
        tradingForms: {
            buy: [
                buyFormActions.opened(),
                buyFormActions.assetChanged({ cryptoId, cryptoDecimals: 8 }),
                buyFormActions.amountLimitsChanged(amountLimits),
                buyFormActions.amountChanged({ amount, amountInput }),
                ...formActions,
            ].reduce(buyFormReducer, undefined),
        },
        wallet: {
            trading: tradingInitialState,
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

const createFilledState = (params: StateParams = {}) => createState({ amount: '0.01', ...params });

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

describe('selectSubmittedBuyQuote', () => {
    const quote = mockBuyQuote();

    it('is the quote of Continue until the form reopens', () => {
        const opened = buyFormReducer(undefined, buyFormActions.opened());
        expect(selectSubmittedBuyQuote({ tradingForms: { buy: opened } })).toBeUndefined();

        const selected = buyFormReducer(
            opened,
            buyFormActions.quoteSelected({
                quote,
                receive: { type: 'external', address: 'selected-address' },
            }),
        );
        const closed = buyFormReducer(selected, buyFormActions.closed());
        expect(selectSelectedBuyReceiveAddress({ tradingForms: { buy: closed } })).toBe(
            'selected-address',
        );
        expect(selectSubmittedBuyQuote({ tradingForms: { buy: closed } })).toEqual(quote);

        const reopened = buyFormReducer(closed, buyFormActions.opened());
        expect(selectSubmittedBuyQuote({ tradingForms: { buy: reopened } })).toBeUndefined();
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
        expect(
            selectBuyFormBaseCurrencyAmount(createSatsState({ amount: '150000' }), undefined),
        ).toBe('150');
    });

    it('values the crypto amount of the quote when the amount is typed in fiat', () => {
        expect(
            selectBuyFormBaseCurrencyAmount(
                createState({
                    amount: '140',
                    amountInput: 'fiat',
                    formActions: [buyFormActions.fiatCurrencyChanged({ fiatCurrency: 'eur' })],
                }),
                mockBuyQuote({ receiveStringAmount: '0.0015' }),
            ),
        ).toBe('150');
    });

    it('is empty without a fiat rate', () => {
        expect(
            selectBuyFormBaseCurrencyAmount(
                createState({ amount: '0.0015', isFiatRateKnown: false }),
                undefined,
            ),
        ).toBe('');
    });
});

describe('selectBuyFormCryptoAmount', () => {
    it('shows the amount of the quote in whole sats', () => {
        expect(
            selectBuyFormCryptoAmount(
                createSatsState({ amount: '150', amountInput: 'fiat' }),
                mockBuyQuote({ receiveStringAmount: '0.001500009' }),
            ),
        ).toBe('150000');
    });
});

describe('selectBuyFormFiatAmount', () => {
    it('shows the amount of the quote with two decimals', () => {
        const quote = mockBuyQuote({ fiatStringAmount: '150.5' });

        expect(selectBuyFormFiatAmount(createState({ amount: '0.0015' }), quote)).toBe('150.50');
    });

    it('keeps the typed amount when a quote arrives', () => {
        const quote = mockBuyQuote({ fiatStringAmount: '149.97' });

        expect(
            selectBuyFormFiatAmount(createState({ amount: '150', amountInput: 'fiat' }), quote),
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
        {
            reason: 'a closed form',
            state: createFilledState({ formActions: [buyFormActions.closed()] }),
        },
        { reason: 'an empty amount', state: createFilledState({ amount: '' }) },
        {
            reason: 'an amount with too many decimals',
            state: createFilledState({ amount: '0.000000001' }),
        },
        {
            reason: 'a country without its subdivision',
            state: createFilledState({
                formActions: [buyFormActions.countryChanged({ country: 'US' })],
            }),
        },
    ])('is undefined for $reason', ({ state }) => {
        expect(
            selectBuyFormQuotesRequestKey(state, createBuyInfo(), receiveAddress),
        ).toBeUndefined();
    });

    it.each(['0.0001', '0.6'])(
        'is defined for %s outside the limits, so new quotes can lift them',
        amount => {
            expect(
                selectBuyFormQuotesRequestKey(
                    createFilledState({ amount }),
                    createBuyInfo(),
                    receiveAddress,
                ),
            ).toBeDefined();
        },
    );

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
        const key = selectBuyFormQuotesRequestKey(createFilledState(), buyInfo, receiveAddress);
        const changedKey = selectBuyFormQuotesRequestKey(
            createFilledState({ formActions }),
            buyInfo,
            receiveAddress,
        );

        expect(key).toBeDefined();
        expect(changedKey).toBeDefined();
        expect(changedKey).not.toBe(key);
    });

    it('changes with the subdivision', () => {
        const createSubdivisionState = (countrySubdivision: string) =>
            createFilledState({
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
        const state = createFilledState();
        const buyInfo = createBuyInfo();

        expect(selectBuyFormQuotesRequestKey(state, buyInfo, 'otherAddress')).not.toBe(
            selectBuyFormQuotesRequestKey(state, buyInfo, receiveAddress),
        );
    });
});

describe('selectBuyFormQuotesRequest', () => {
    it('sends an amount typed in bitcoin as it is, with the country of the catalog', () => {
        expect(
            selectBuyFormQuotesRequest(createFilledState(), {
                buyInfo: createBuyInfo(),
                receiveAddress,
                receiveCurrency: bitcoin,
            }),
        ).toEqual({
            wantCrypto: true,
            cryptoStringAmount: '0.01',
            fiatCurrency: 'USD',
            country: 'CZ',
            subdivision: undefined,
            receiveCurrency: bitcoin,
            receiveAddress,
        });
    });

    it('sends the fiat currency, country and subdivision picked in the form', () => {
        const state = createFilledState({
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

        expect(
            selectBuyFormQuotesRequest(state, {
                buyInfo: createBuyInfo(),
                receiveAddress,
                receiveCurrency: bitcoin,
            }),
        ).toEqual({
            wantCrypto: false,
            fiatStringAmount: '150',
            fiatCurrency: 'EUR',
            country: 'US',
            subdivision: 'TX',
            receiveCurrency: bitcoin,
            receiveAddress,
        });
    });

    it('requests the amount of the typed side only', () => {
        const fiat = createState({ amount: '150', amountInput: 'fiat', cryptoId: ethereum });
        const crypto = createSatsState({ amount: '150000', amountInput: 'crypto' });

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
