import { type UnknownAction } from '@reduxjs/toolkit';
import { type CryptoId } from 'invity-api';

import { fiatRatesInitialState, initialWalletSettingsState } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { PROTO } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type SellFormSelectorState,
    selectSellFormAmount,
    selectSellFormAmountError,
    selectSellFormBaseCurrencyAmount,
    selectSellFormComposeAmount,
    selectSellFormCountry,
    selectSellFormCountrySubdivision,
    selectSellFormCryptoAmount,
    selectSellFormCryptoId,
    selectSellFormFiatAmount,
    selectSellFormFractionAmount,
    selectSellFormIsSubdivisionMissing,
    selectSellFormQuoteBalanceError,
    selectSellFormQuotesRequest,
    selectSellFormQuotesRequestKey,
} from './sellFormSelectors';
import { type SellFormAmountInput, sellFormActions, sellFormReducer } from './sellFormSlice';
import { mockSellCatalog, mockSellQuote, mockSellRequest } from '../../../mocks';
import { initialState as tradingInitialState } from '../../reducers/tradingCommonReducer';
import {
    selectTradingFormAccount,
    selectTradingFormCryptoId,
} from '../../selectors/tradingSelectors';
import { type TradingAmountLimitProps } from '../../types';

jest.mock('../../selectors/tradingSelectors', () => ({
    ...jest.requireActual('../../selectors/tradingSelectors'),
    selectTradingFormAccount: jest.fn(),
    selectTradingFormCryptoId: jest.fn(),
}));

const bitcoin = 'bitcoin' as CryptoId;
const tether = 'ethereum--0xdac17f958d2ee523a2206206994597c13d831ec7' as CryptoId;
const solana = 'solana' as CryptoId;
const ethereum = 'ethereum' as CryptoId;
const bitcoinRate = 100_000;

const bitcoinAccount = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    balance: '100000000',
    availableBalance: '100000000',
});

const tetherAccount = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    tokens: [
        {
            standard: 'ERC20',
            contract: '0xdac17f958d2ee523a2206206994597c13d831ec7',
            symbol: 'usdt',
            decimals: 6,
            balance: '50',
        },
    ],
});

const solanaAccount = mockWalletAccount({
    symbol: asNetworkSymbol('sol'),
    balance: '1000000000',
    availableBalance: '1000000000',
    formattedBalance: '1',
});

const sellCatalog = mockSellCatalog();

type StateParams = {
    bitcoinAmountUnit?: PROTO.AmountUnit;
    amount?: string;
    amountInput?: SellFormAmountInput;
    formActions?: UnknownAction[];
    amountLimits?: TradingAmountLimitProps;
};

const createState = ({
    bitcoinAmountUnit = PROTO.AmountUnit.BITCOIN,
    amount = '',
    amountInput = 'crypto',
    formActions = [],
    amountLimits,
}: StateParams = {}) =>
    ({
        tradingForms: {
            sell: [
                sellFormActions.opened(),
                sellFormActions.amountLimitsChanged(amountLimits),
                sellFormActions.amountChanged({ amount, amountInput }),
                ...formActions,
            ].reduce(sellFormReducer, undefined),
        },
        wallet: {
            trading: tradingInitialState,
            settings: { ...initialWalletSettingsState, bitcoinAmountUnit },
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
    }) as unknown as SellFormSelectorState;

const mockFormAsset = (account: Account | undefined, cryptoId: CryptoId | undefined) => {
    jest.mocked(selectTradingFormAccount).mockReturnValue(account);
    jest.mocked(selectTradingFormCryptoId).mockReturnValue(cryptoId);
};

beforeEach(() => {
    mockFormAsset(bitcoinAccount, bitcoin);
});

afterEach(() => {
    jest.resetAllMocks();
});

describe('selectSellFormCryptoId', () => {
    it('is the picked asset only while its account is the one sold from', () => {
        const formActions = [
            sellFormActions.assetChanged({
                accountKey: tetherAccount.key,
                cryptoId: tether,
                cryptoDecimals: 6,
            }),
        ];

        mockFormAsset(tetherAccount, ethereum);

        expect(selectSellFormCryptoId(createState({ formActions }))).toBe(tether);

        mockFormAsset(bitcoinAccount, bitcoin);

        expect(selectSellFormCryptoId(createState({ formActions }))).toBe(bitcoin);
    });
});

describe('selectSellFormQuoteBalanceError', () => {
    it('checks the selected quote against the balance without blocking fiat requests', () => {
        const state = createState({ amountInput: 'fiat', amount: '1000' });
        const expensive = mockSellQuote({ cryptoStringAmount: '1.00000001' });
        const affordable = mockSellQuote({ cryptoStringAmount: '1' });

        expect(selectSellFormQuoteBalanceError(state, undefined)).toBeUndefined();
        expect(selectSellFormQuoteBalanceError(state, expensive)).toEqual({
            type: 'notEnoughBalance',
        });
        expect(selectSellFormQuotesRequestKey(state, sellCatalog)).toBeDefined();
        expect(selectSellFormQuoteBalanceError(state, affordable)).toBeUndefined();
    });

    it('checks the token balance rather than the network balance for a fiat quote', () => {
        mockFormAsset(tetherAccount, tether);
        const state = createState({ amountInput: 'fiat', amount: '50' });

        expect(
            selectSellFormQuoteBalanceError(state, mockSellQuote({ cryptoStringAmount: '50' })),
        ).toBeUndefined();
        expect(
            selectSellFormQuoteBalanceError(state, mockSellQuote({ cryptoStringAmount: '50.01' })),
        ).toEqual({
            type: 'notEnoughBalance',
        });
    });
});

describe('selectSellFormAmountError', () => {
    it('checks an amount in sats as whole sats against the balance and BTC limits', () => {
        const amountLimits: TradingAmountLimitProps = { currency: 'btc', maxCrypto: '0.5' };
        const getError = (amount: string) =>
            selectSellFormAmountError(
                createState({ bitcoinAmountUnit: PROTO.AmountUnit.SATOSHI, amount, amountLimits }),
            );

        expect(getError('50000000')).toBeUndefined();
        expect(getError('50000000.5')).toEqual({ type: 'integer' });
        expect(getError('50000001')).toEqual({ type: 'maxCrypto', amount: '0.5' });
        expect(getError('100000001')).toEqual({ type: 'notEnoughBalance' });
    });

    it('accepts the whole balance', () => {
        expect(selectSellFormAmountError(createState({ amount: '1' }))).toBeUndefined();
    });

    it('rejects a crypto amount above the balance', () => {
        expect(selectSellFormAmountError(createState({ amount: '1.5' }))).toEqual({
            type: 'notEnoughBalance',
        });
    });

    it('rejects a base currency amount worth more than the balance', () => {
        const state = createState({ amount: '150000', amountInput: 'base-currency' });

        expect(selectSellFormAmount(state)).toBe('1.5');
        expect(selectSellFormAmountError(state)).toEqual({ type: 'notEnoughBalance' });
    });

    it('does not compare a fiat amount with the balance', () => {
        const state = createState({ amount: '1000000', amountInput: 'fiat' });

        expect(selectSellFormAmountError(state)).toBeUndefined();
    });

    it('compares a token amount with the token balance and its decimals', () => {
        mockFormAsset(tetherAccount, tether);

        expect(selectSellFormAmountError(createState({ amount: '50' }))).toBeUndefined();
        expect(selectSellFormAmountError(createState({ amount: '50.1' }))).toEqual({
            type: 'notEnoughBalance',
        });
        expect(selectSellFormAmountError(createState({ amount: '1.1234567' }))).toEqual({
            type: 'decimals',
            decimals: 6,
        });
    });

    it('reports the balance before the limits', () => {
        const amountLimits: TradingAmountLimitProps = { currency: 'btc', maxCrypto: '0.5' };

        expect(selectSellFormAmountError(createState({ amount: '0.7', amountLimits }))).toEqual({
            type: 'maxCrypto',
            amount: '0.5',
        });
        expect(selectSellFormAmountError(createState({ amount: '1.5', amountLimits }))).toEqual({
            type: 'notEnoughBalance',
        });
    });

    it('reports the fiat limits of a fiat amount', () => {
        const state = createState({
            amount: '10',
            amountInput: 'fiat',
            amountLimits: { currency: 'usd', minFiat: '20' },
        });

        expect(selectSellFormAmountError(state)).toMatchObject({ type: 'minFiat' });
    });

    it('reports the network reserve of a crypto amount before the limits', () => {
        const amountLimits: TradingAmountLimitProps = { currency: 'sol', maxCrypto: '0.5' };

        mockFormAsset(solanaAccount, solana);

        expect(selectSellFormAmountError(createState({ amount: '0.997' }))).toBeUndefined();
        expect(selectSellFormAmountError(createState({ amount: '0.998', amountLimits }))).toEqual({
            type: 'networkReserve',
        });
    });
});

describe('selectSellFormFractionAmount', () => {
    it('lowers a fraction by the network reserve and the fee', () => {
        const account = mockWalletAccount({
            symbol: asNetworkSymbol('sol'),
            balance: '4000000',
            availableBalance: '4000000',
            formattedBalance: '0.004',
        });

        mockFormAsset(account, solana);

        expect(
            selectSellFormFractionAmount(createState(), { divisor: 4, feeInSubunits: '5000' }),
        ).toBe('0.000995');
    });
});

describe('selectSellFormComposeAmount', () => {
    it('composes the requested crypto amount in sats when sats are on', () => {
        const state = createState({
            bitcoinAmountUnit: PROTO.AmountUnit.SATOSHI,
            amount: '1000000',
            formActions: [
                sellFormActions.quotesRequestDebounced({
                    request: { ...mockSellRequest, cryptoStringAmount: '0.01' },
                    accountKey: bitcoinAccount.key,
                }),
            ],
        });

        expect(selectSellFormComposeAmount(state, undefined)).toBe('1000000');
    });
});

describe('selectSellFormCountry', () => {
    it('is the country of the catalog until one is chosen', () => {
        expect(selectSellFormCountry(createState(), sellCatalog)).toBe('CZ');
        expect(
            selectSellFormCountry(
                createState({ formActions: [sellFormActions.countryChanged({ country: 'DE' })] }),
                sellCatalog,
            ),
        ).toBe('DE');
    });

    it('uses the subdivision of the catalog only with its country', () => {
        const usCatalog = { ...sellCatalog, country: 'US' as const, countrySubdivision: 'NY' };

        expect(selectSellFormCountrySubdivision(createState(), usCatalog)).toBe('NY');
        expect(
            selectSellFormCountrySubdivision(
                createState({ formActions: [sellFormActions.countryChanged({ country: 'CA' })] }),
                usCatalog,
            ),
        ).toBeUndefined();
    });

    it('misses the subdivision of a country that requires one', () => {
        const state = createState({
            formActions: [sellFormActions.countryChanged({ country: 'US' })],
        });

        expect(selectSellFormIsSubdivisionMissing(state, sellCatalog)).toBe(true);
        expect(selectSellFormIsSubdivisionMissing(createState(), sellCatalog)).toBe(false);
    });
});

describe('amounts of the other side', () => {
    const quote = mockSellQuote({ fiatStringAmount: '1234.5', cryptoStringAmount: '0.0123456789' });

    it('takes the fiat amount of a crypto amount from the quote', () => {
        const state = createState({ amount: '0.01' });

        expect(selectSellFormCryptoAmount(state, quote)).toBe('0.01');
        expect(selectSellFormFiatAmount(state, quote)).toBe('1234.50');
        expect(selectSellFormFiatAmount(state, undefined)).toBe('');
    });

    it('takes the crypto amount of a fiat amount from the quote, cut to the asset decimals', () => {
        const state = createState({ amount: '1000', amountInput: 'fiat' });

        expect(selectSellFormFiatAmount(state, quote)).toBe('1000');
        expect(selectSellFormCryptoAmount(state, quote)).toBe('0.01234567');
        expect(selectSellFormCryptoAmount(state, undefined)).toBe('');
    });

    it('converts the crypto amount to the base currency', () => {
        expect(selectSellFormBaseCurrencyAmount(createState({ amount: '0.01' }), undefined)).toBe(
            '1000',
        );
    });
});

describe('selectSellFormQuotesRequest', () => {
    it('validates sats against the BTC limit and requests the amount in BTC', () => {
        const state = createState({
            bitcoinAmountUnit: PROTO.AmountUnit.SATOSHI,
            amount: '1000000',
            amountLimits: { currency: 'btc', maxCrypto: '0.01' },
        });

        expect(selectSellFormQuotesRequest(state, sellCatalog)?.cryptoStringAmount).toBe('0.01');
    });

    it('requests quotes for a crypto amount', () => {
        expect(selectSellFormQuotesRequest(createState({ amount: '0.01' }), sellCatalog)).toEqual({
            amountInCrypto: true,
            cryptoStringAmount: '0.01',
            cryptoCurrency: bitcoin,
            fiatCurrency: 'USD',
            country: 'CZ',
            subdivision: undefined,
            flows: ['BANK_ACCOUNT', 'PAYMENT_GATE'],
        });
    });

    it('requests quotes for a fiat amount in the chosen currency and country', () => {
        const state = createState({
            amount: '100',
            amountInput: 'fiat',
            formActions: [
                sellFormActions.fiatCurrencyChanged({ fiatCurrency: 'eur' }),
                sellFormActions.countrySubdivisionChanged({
                    country: 'US',
                    countrySubdivision: 'NY',
                }),
            ],
        });

        expect(selectSellFormQuotesRequest(state, sellCatalog)).toMatchObject({
            amountInCrypto: false,
            fiatStringAmount: '100',
            fiatCurrency: 'EUR',
            country: 'US',
            subdivision: 'NY',
        });
    });

    it('requests the crypto amount of a base currency amount', () => {
        const state = createState({ amount: '1000', amountInput: 'base-currency' });

        expect(selectSellFormQuotesRequest(state, sellCatalog)).toMatchObject({
            amountInCrypto: true,
            cryptoStringAmount: '0.01',
        });
    });

    it.each<[string, StateParams]>([
        ['without an amount', {}],
        ['with a zero amount', { amount: '0' }],
        ['with an amount above the balance', { amount: '1.5' }],
        ['of a closed form', { amount: '0.01', formActions: [sellFormActions.closed()] }],
        [
            'without the subdivision of a country that requires one',
            { amount: '0.01', formActions: [sellFormActions.countryChanged({ country: 'US' })] },
        ],
    ])('requests nothing %s', (_, params) => {
        const state = createState(params);

        expect(selectSellFormQuotesRequest(state, sellCatalog)).toBeUndefined();
        expect(selectSellFormQuotesRequestKey(state, sellCatalog)).toBeUndefined();
    });

    it('requests nothing without an account to sell from', () => {
        mockFormAsset(undefined, undefined);

        expect(
            selectSellFormQuotesRequest(createState({ amount: '0.01' }), sellCatalog),
        ).toBeUndefined();
    });

    it.each(['0.0001', '0.6'])(
        'is defined for %s outside the limits, so new quotes can lift them',
        amount => {
            const amountLimits: TradingAmountLimitProps = {
                currency: 'btc',
                minCrypto: '0.0002',
                maxCrypto: '0.5',
            };

            expect(
                selectSellFormQuotesRequestKey(createState({ amount, amountLimits }), sellCatalog),
            ).toBeDefined();
        },
    );

    it('changes the request key with every input of the request', () => {
        const key = selectSellFormQuotesRequestKey(createState({ amount: '0.01' }), sellCatalog);
        const changes: StateParams[] = [
            { amount: '0.02' },
            { amount: '0.01', amountInput: 'fiat' },
            {
                amount: '0.01',
                formActions: [sellFormActions.fiatCurrencyChanged({ fiatCurrency: 'eur' })],
            },
            { amount: '0.01', formActions: [sellFormActions.countryChanged({ country: 'DE' })] },
        ];

        changes.forEach(params => {
            expect(selectSellFormQuotesRequestKey(createState(params), sellCatalog)).not.toBe(key);
        });
    });

    it('keeps the request key when only the offer choice changes', () => {
        const state = createState({
            amount: '0.01',
            formActions: [
                sellFormActions.paymentMethodChanged({ paymentMethod: 'creditCard' }),
                sellFormActions.providerChanged({ provider: 'provider1' }),
            ],
        });

        expect(selectSellFormQuotesRequestKey(state, sellCatalog)).toBe(
            selectSellFormQuotesRequestKey(createState({ amount: '0.01' }), sellCatalog),
        );
    });
});
