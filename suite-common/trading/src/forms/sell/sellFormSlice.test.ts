import { type CryptoId } from 'invity-api';

import { type AccountKey } from '@suite-common/wallet-types';

import {
    type SellFormDebouncedQuotesRequest,
    sellFormActions as actions,
    sellFormReducer as reduce,
} from './sellFormSlice';
import { mockSellRequest } from '../../../mocks';
import { tradingSellActions } from '../../reducers/sellReducer';

const accountKey = 'test-account' as AccountKey;
const otherAccountKey = 'other-account' as AccountKey;
const tether = 'ethereum--0xdac17f958d2ee523a2206206994597c13d831ec7' as CryptoId;
const quotesRequest: SellFormDebouncedQuotesRequest = { request: mockSellRequest, accountKey };

const createFilledState = () =>
    [
        actions.amountChanged({ amount: '100', amountInput: 'fiat' }),
        actions.fiatCurrencyChanged({ fiatCurrency: 'eur' }),
        actions.countrySubdivisionChanged({ country: 'US', countrySubdivision: 'NY' }),
        actions.paymentMethodChanged({ paymentMethod: 'creditCard' }),
        actions.providerChanged({ provider: 'provider1' }),
        actions.assetChanged({ accountKey, cryptoId: tether, cryptoDecimals: 6 }),
        actions.amountLimitsChanged({ currency: 'eur', minFiat: '20' }),
        actions.quotesRequestDebounced(quotesRequest),
    ].reduce(reduce, reduce(undefined, actions.opened()));

it('starts with the amount in crypto', () => {
    expect(reduce(undefined, actions.opened())).toMatchObject({
        amount: '',
        amountInput: 'crypto',
        isOpen: true,
        instanceId: 1,
    });
});

it('keeps the inputs when the form closes and reopens as a new instance', () => {
    const filled = createFilledState();
    const reopened = reduce(reduce(filled, actions.closed()), actions.opened());

    expect(reopened).toEqual({ ...filled, instanceId: filled.instanceId + 1 });
});

it('drops the provider when the payment method changes', () => {
    const state = reduce(
        createFilledState(),
        actions.paymentMethodChanged({ paymentMethod: 'bankTransfer' }),
    );

    expect(state).toMatchObject({ paymentMethod: 'bankTransfer', provider: undefined });
});

it('drops the subdivision and the limits when the country changes', () => {
    const state = reduce(createFilledState(), actions.countryChanged({ country: 'CZ' }));

    expect(state).toMatchObject({
        country: 'CZ',
        countrySubdivision: undefined,
        amountLimits: undefined,
    });
});

it.each([
    {
        name: 'cuts a crypto amount to the decimals of the new asset',
        amount: '1.123456789',
        amountInput: 'crypto' as const,
        expected: '1.123456',
    },
    {
        name: 'cuts an amount from a fraction button to the decimals of the new asset',
        amount: '1.123456789',
        amountInput: 'fraction' as const,
        expected: '1.123456',
    },
    {
        name: 'keeps an amount typed in the base currency when the asset changes',
        amount: '5.123456789',
        amountInput: 'base-currency' as const,
        expected: '5.123456789',
    },
])('$name', ({ amount, amountInput, expected }) => {
    const state = [
        actions.amountChanged({ amount, amountInput }),
        actions.assetChanged({ accountKey, cryptoId: tether, cryptoDecimals: 6 }),
    ].reduce(reduce, reduce(undefined, actions.opened()));

    expect(state).toMatchObject({ amount: expected, asset: { accountKey, cryptoId: tether } });
});

it.each([
    {
        name: 'a typed amount ends Max and drops the fraction button',
        action: actions.amountChanged({ amount: '1', amountInput: 'crypto' }),
        expected: { amountInput: 'crypto', isMax: false, fractionButton: undefined },
    },
    {
        name: 'an asset change ends Max and keeps the fraction button',
        action: actions.assetChanged({ accountKey, cryptoId: tether, cryptoDecimals: 6 }),
        expected: { amountInput: 'fraction', isMax: false, fractionButton: 'max' },
    },
    {
        name: 'a fiat currency change ends Max and drops the fraction button',
        action: actions.fiatCurrencyChanged({ fiatCurrency: 'usd' }),
        expected: { amountInput: 'fraction', isMax: false, fractionButton: undefined },
    },
    {
        name: 'an amount unit change keeps Max and the fraction button',
        action: actions.cryptoAmountUnitChanged({ isAmountInSats: false, decimals: 8 }),
        expected: { amountInput: 'fraction', isMax: true, fractionButton: 'max' },
    },
    {
        name: 'reopening the form keeps Max and drops the fraction button',
        action: actions.opened(),
        expected: { amountInput: 'fraction', isMax: true, fractionButton: undefined },
    },
])('$name', ({ action, expected }) => {
    const composedMax = [
        actions.fractionApplied({ amount: '', fractionButton: 'max' }),
        actions.maxAmountComposed({ amount: '0.9' }),
    ].reduce(reduce, reduce(undefined, actions.opened()));

    expect(composedMax).toMatchObject({
        amount: '0.9',
        amountInput: 'fraction',
        isMax: true,
        fractionButton: 'max',
    });
    expect(reduce(composedMax, action)).toMatchObject(expected);
});

it('drops the limits when the fiat currency changes', () => {
    const state = reduce(createFilledState(), actions.fiatCurrencyChanged({ fiatCurrency: 'usd' }));

    expect(state.amountLimits).toBeUndefined();
});

it.each([
    {
        name: 'the sell quotes and params are cleared',
        action: tradingSellActions.clearQuotesAndParams(),
        expectedAccountKey: accountKey,
    },
    {
        name: 'the trading account is unset',
        action: tradingSellActions.setTradingAccountKey(undefined),
        expectedAccountKey: undefined,
    },
    {
        name: 'the account changes without an asset change',
        action: tradingSellActions.setTradingAccountKey(otherAccountKey),
        expectedAccountKey: otherAccountKey,
    },
])('resets the inputs as a new instance when $name', ({ action, expectedAccountKey }) => {
    const filled = createFilledState();

    expect(reduce(filled, action)).toEqual({
        ...reduce(undefined, { type: 'init' }),
        accountKey: expectedAccountKey,
        instanceId: filled.instanceId + 1,
        isOpen: true,
        debouncedQuotesRequest: quotesRequest,
    });
});

it('keeps the inputs and drops the limits when the account of the picked asset is set', () => {
    const filled = createFilledState();

    expect(reduce(filled, tradingSellActions.setTradingAccountKey(accountKey))).toEqual({
        ...filled,
        amountLimits: undefined,
    });
});
