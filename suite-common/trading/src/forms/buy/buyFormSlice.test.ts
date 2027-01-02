import { type CryptoId } from 'invity-api';

import { type AccountKey } from '@suite-common/wallet-types';

import {
    type BuyFormDebouncedQuotesRequest,
    buyFormActions as actions,
    buyFormReducer as reduce,
} from './buyFormSlice';
import { mockBuyQuote } from '../../../mocks';
import { tradingBuyActions } from '../../reducers/buyReducer';

const accountKey = 'test-account' as AccountKey;
const quotesRequest: BuyFormDebouncedQuotesRequest = {
    request: {
        wantCrypto: false,
        fiatStringAmount: '100',
        fiatCurrency: 'EUR',
        receiveCurrency: 'bitcoin' as CryptoId,
    },
    receiveAccountKey: accountKey,
};

it('keeps the resolved destination separate from the original choice until reopening', () => {
    const receive = { type: 'account', accountKey, address: 'resolved' } as const;
    const selection = actions.quoteSelected({
        quote: mockBuyQuote(),
        receive,
    });

    const initial = reduce(undefined, actions.receiveAccountChanged({ accountKey }));
    const closed = reduce(reduce(initial, selection), actions.closed());
    expect(closed.receive).toEqual(initial.receive);
    expect(closed.selection).toEqual(selection.payload);

    const reopened = reduce(closed, actions.opened());
    expect(reopened.receive).toEqual(initial.receive);
    expect(reopened.selection).toBeUndefined();
});

it('replaces the external address and extra field when selecting a Suite account', () => {
    const external = { address: 'external', extraField: '123' };
    const state = reduce(undefined, actions.externalReceiveAddressChanged(external));
    expect(state.receive).toEqual({ type: 'external', ...external });
    expect(reduce(state, actions.receiveAccountChanged({ accountKey })).receive).toEqual({
        type: 'account',
        accountKey,
    });
});

it('keeps the address after an amount edit but clears it on an asset switch', () => {
    const destination = { accountKey, address: 'selected' };
    const selected = reduce(undefined, actions.receiveAccountAddressChanged(destination));
    const amount = { amount: '2', amountInput: 'crypto' } as const;
    const edited = reduce(selected, actions.amountChanged(amount));
    expect(edited).toMatchObject({ ...amount, receive: { type: 'account', ...destination } });

    const switched = reduce(
        edited,
        actions.assetChanged({ cryptoId: 'bitcoin' as CryptoId, cryptoDecimals: 8 }),
    );
    expect(switched).toMatchObject({ cryptoId: 'bitcoin', receive: undefined });
});

it('rounds the crypto amount down to the decimals of the new asset', () => {
    const amount = reduce(
        undefined,
        actions.amountChanged({ amount: '1.123456789', amountInput: 'crypto' }),
    );
    expect(
        reduce(
            amount,
            actions.assetChanged({ cryptoId: 'cardano' as CryptoId, cryptoDecimals: 6 }),
        ),
    ).toMatchObject({ amount: '1.123456', amountInput: 'crypto' });
});

it.each(['fiat', 'base-currency'] as const)(
    'keeps the %s amount when the asset changes',
    amountInput => {
        const amount = reduce(undefined, actions.amountChanged({ amount: '1.123', amountInput }));
        expect(
            reduce(
                amount,
                actions.assetChanged({ cryptoId: 'cardano' as CryptoId, cryptoDecimals: 6 }),
            ).amount,
        ).toBe('1.123');
    },
);

it('converts a units amount to whole sats when the asset changes to bitcoin', () => {
    const units = reduce(
        undefined,
        actions.amountChanged({ amount: '0.001500009', amountInput: 'crypto' }),
    );
    expect(
        reduce(
            units,
            actions.assetChanged({
                cryptoId: 'bitcoin' as CryptoId,
                cryptoDecimals: 0,
                amountUnitChange: { isAmountInSats: true, networkDecimals: 8 },
            }),
        ).amount,
    ).toBe('150000');
});

it.each([
    { isAmountInSats: true, amount: '0.0015', converted: '150000' },
    { isAmountInSats: false, amount: '150000', converted: '0.0015' },
])(
    'converts the crypto amount $amount when the bitcoin unit changes',
    ({ isAmountInSats, amount, converted }) => {
        const typed = reduce(undefined, actions.amountChanged({ amount, amountInput: 'crypto' }));
        expect(
            reduce(typed, actions.cryptoAmountUnitChanged({ isAmountInSats, networkDecimals: 8 }))
                .amount,
        ).toBe(converted);
    },
);

it.each(['fiat', 'base-currency'] as const)(
    'keeps the %s amount when the bitcoin unit changes',
    amountInput => {
        const typed = reduce(undefined, actions.amountChanged({ amount: '100', amountInput }));
        expect(
            reduce(
                typed,
                actions.cryptoAmountUnitChanged({ isAmountInSats: true, networkDecimals: 8 }),
            ).amount,
        ).toBe('100');
    },
);

it('keeps an empty crypto amount when the asset changes', () => {
    const amount = reduce(undefined, actions.amountChanged({ amount: '', amountInput: 'crypto' }));
    expect(
        reduce(amount, actions.assetChanged({ cryptoId: 'cardano' as CryptoId, cryptoDecimals: 6 }))
            .amount,
    ).toBe('');
});

it('debounces the quotes until the request is replaced', () => {
    const debouncing = reduce(undefined, actions.quotesDebounceStarted());
    expect(debouncing.isDebouncingQuotes).toBe(true);

    expect(
        reduce(debouncing, actions.quotesRequestDebounced(quotesRequest)).isDebouncingQuotes,
    ).toBe(false);
});

it('replaces the debounced quotes request', () => {
    const debounced = reduce(undefined, actions.quotesRequestDebounced(quotesRequest));

    expect(debounced.debouncedQuotesRequest).toBe(quotesRequest);
    expect(
        reduce(debounced, actions.quotesRequestDebounced(undefined)).debouncedQuotesRequest,
    ).toBeUndefined();
});

it('keeps the debounced quotes request when the form resets', () => {
    const debounced = reduce(undefined, actions.quotesRequestDebounced(quotesRequest));

    expect(reduce(debounced, tradingBuyActions.clearQuotesAndParams()).debouncedQuotesRequest).toBe(
        quotesRequest,
    );
});

it.each([
    { name: 'the quotes and params are cleared', action: tradingBuyActions.clearQuotesAndParams() },
    {
        name: 'the buy trading account is unset',
        action: tradingBuyActions.setTradingAccountKey(undefined),
    },
])('resets the form when $name', ({ action }) => {
    const opened = reduce(undefined, actions.opened());
    const filled = [
        actions.amountChanged({ amount: '100', amountInput: 'crypto' }),
        actions.assetChanged({ cryptoId: 'ethereum' as CryptoId, cryptoDecimals: 18 }),
        actions.fiatCurrencyChanged({ fiatCurrency: 'czk' }),
        actions.countrySubdivisionChanged({ country: 'US', countrySubdivision: 'CA' }),
        actions.externalReceiveAddressChanged({ address: 'external', extraField: '123' }),
        actions.providerChanged({ provider: 'provider' }),
    ].reduce((state, change) => reduce(state, change), opened);

    const reset = reduce(filled, action);
    expect(reset.instanceId).not.toBe(filled.instanceId);
    expect(reset).toEqual({ ...opened, instanceId: reset.instanceId });
});

it('keeps the form when the buy trading account is set', () => {
    const typed = reduce(undefined, actions.amountChanged({ amount: '100', amountInput: 'fiat' }));

    expect(reduce(typed, tradingBuyActions.setTradingAccountKey(accountKey))).toBe(typed);
});

it('clears the subdivision when the country changes', () => {
    const subdivision = { country: 'US', countrySubdivision: 'CA' } as const;
    const selected = reduce(undefined, actions.countrySubdivisionChanged(subdivision));
    expect(selected).toMatchObject(subdivision);
    expect(reduce(selected, actions.countryChanged({ country: 'CZ' }))).toMatchObject({
        country: 'CZ',
        countrySubdivision: undefined,
    });
});

it('clears the selected provider when the payment method changes', () => {
    const selected = reduce(undefined, actions.providerChanged({ provider: 'banxa' }));
    expect(selected.provider).toBe('banxa');
    expect(
        reduce(selected, actions.paymentMethodChanged({ paymentMethod: 'applePay' })),
    ).toMatchObject({ paymentMethod: 'applePay', provider: undefined });
});

it.each([
    actions.assetChanged({ cryptoId: 'bitcoin' as CryptoId, cryptoDecimals: 8 }),
    actions.fiatCurrencyChanged({ fiatCurrency: 'usd' }),
    actions.countryChanged({ country: 'CZ' }),
    actions.countrySubdivisionChanged({ country: 'US', countrySubdivision: 'CA' }),
])('clears the amount limits on $type', action => {
    const limited = reduce(
        undefined,
        actions.amountLimitsChanged({ currency: 'EUR', minFiat: '20' }),
    );
    expect(reduce(limited, action).amountLimits).toBeUndefined();
});
