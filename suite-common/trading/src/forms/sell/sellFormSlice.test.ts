import { type AccountKey } from '@suite-common/wallet-types';

import {
    type SellFormDebouncedQuotesRequest,
    sellFormActions as actions,
    sellFormReducer as reduce,
} from './sellFormSlice';
import { mockSellRequest } from '../../../mocks';
import { tradingSellActions } from '../../reducers/sellReducer';

const accountKey = 'test-account' as AccountKey;
const quotesRequest: SellFormDebouncedQuotesRequest = { request: mockSellRequest, accountKey };

const createFilledState = () =>
    [
        actions.amountChanged({ amount: '100', amountInput: 'fiat' }),
        actions.fiatCurrencyChanged({ fiatCurrency: 'eur' }),
        actions.countrySubdivisionChanged({ country: 'US', countrySubdivision: 'NY' }),
        actions.paymentMethodChanged({ paymentMethod: 'creditCard' }),
        actions.providerChanged({ provider: 'provider1' }),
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

it('drops the limits when the fiat currency changes', () => {
    const state = reduce(createFilledState(), actions.fiatCurrencyChanged({ fiatCurrency: 'usd' }));

    expect(state.amountLimits).toBeUndefined();
});

it.each([
    {
        name: 'the sell quotes and params are cleared',
        action: tradingSellActions.clearQuotesAndParams(),
    },
    {
        name: 'the trading account is unset',
        action: tradingSellActions.setTradingAccountKey(undefined),
    },
])('resets the inputs as a new instance when $name', ({ action }) => {
    const filled = createFilledState();

    expect(reduce(filled, action)).toEqual({
        ...reduce(undefined, { type: 'init' }),
        instanceId: filled.instanceId + 1,
        isOpen: true,
        debouncedQuotesRequest: quotesRequest,
    });
});

it('keeps the inputs and drops the limits when a trading account is set', () => {
    const filled = createFilledState();

    expect(reduce(filled, tradingSellActions.setTradingAccountKey(accountKey))).toEqual({
        ...filled,
        amountLimits: undefined,
    });
});
