import { type CryptoId } from 'invity-api';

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
    selectBuyFormQuotesRequest,
    selectBuyFormReceiveExtraField,
    selectSelectedBuyReceiveAddress,
    selectSubmittedBuyQuote,
    selectSubmittedBuyReceiveExtraField,
} from './buyFormSelectors';
import { type BuyFormAmountInput, buyFormActions, buyFormReducer } from './buyFormSlice';
import { mockBuyQuote, mockBuyRequest } from '../../../mocks';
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
};

const createState = ({
    amount = '',
    amountInput = 'crypto',
    cryptoId = bitcoin,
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
                request: mockBuyRequest,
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
                request: mockBuyRequest,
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

describe('selectBuyFormQuotesRequest', () => {
    it('requests the amount of the typed side only', () => {
        const fiat = createState({ amount: '150', amountInput: 'fiat', cryptoId: ethereum });
        const crypto = createState({ amount: '150000', amountInput: 'crypto' });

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
        expect(selectBuyFormBaseCurrencyAmount(createState({ amount: '150000' }), undefined)).toBe(
            '150',
        );
    });
});

describe('selectBuyFormCryptoAmount', () => {
    it('shows the amount of the quote in whole sats', () => {
        expect(
            selectBuyFormCryptoAmount(
                createState({ amount: '150', amountInput: 'fiat' }),
                mockBuyQuote({ receiveStringAmount: '0.001500009' }),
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
