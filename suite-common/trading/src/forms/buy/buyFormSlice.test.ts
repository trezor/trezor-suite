import { type CryptoId } from 'invity-api';

import { type AccountKey } from '@suite-common/wallet-types';

import { buyFormActions as actions, buyFormReducer as reduce } from './buyFormSlice';
import { mockBuyQuote } from '../../../mocks/mockBuyQuote';
import { tradingBuyActions } from '../../reducers/buyReducer';

const accountKey = 'test-account' as AccountKey;

it('keeps the resolved destination separate from the original choice until reopening', () => {
    const receive = { type: 'account', accountKey, address: 'resolved' } as const;
    const selection = actions.formSubmitted({
        quote: mockBuyQuote({ exchange: 'provider' }),
        receive,
    });

    const initial = reduce(undefined, actions.receiveAccountChanged({ accountKey }));
    const closed = reduce(reduce(initial, selection), actions.closed());
    expect(closed.receive).toEqual(initial.receive);
    expect(closed.selectedQuote).toEqual(selection.payload.quote);
    expect(closed.submittedReceive).toEqual(receive);
    const lateRefresh = reduce(closed, actions.quoteUpdated(mockBuyQuote()));
    expect(lateRefresh.selectedQuote).toEqual(selection.payload.quote);

    const reopened = reduce(closed, actions.opened());
    expect(reopened.receive).toEqual(initial.receive);
    expect(reopened.selectedQuote).toBeUndefined();
    expect(reopened.submittedReceive).toBeUndefined();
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

it('updates the selected quote and preferences together and drops the live quote on close', () => {
    const opened = reduce(undefined, actions.opened());
    const card = mockBuyQuote();
    const bank = mockBuyQuote({ paymentMethod: 'bankTransfer' });
    const chosen = reduce(opened, actions.providerChanged(card));
    expect(chosen).toMatchObject({ provider: card.provider.id, selectedQuote: card });
    const changed = reduce(chosen, actions.paymentMethodChanged(bank));
    expect(changed).toMatchObject({
        provider: undefined,
        paymentMethod: 'bankTransfer',
        selectedQuote: bank,
    });
    expect(reduce(changed, actions.closed()).selectedQuote).toBeUndefined();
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
        actions.providerChanged(mockBuyQuote()),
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
