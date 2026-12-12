import { type CryptoId } from 'invity-api';

import { type AccountKey } from '@suite-common/wallet-types';

import { buyFormActions as actions, buyFormReducer as reduce } from './buyFormSlice';
import { tradingActions } from '../../reducers/tradingCommonReducer';

const accountKey = 'test-account' as AccountKey;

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

    const switched = reduce(edited, actions.assetChanged({ cryptoId: 'bitcoin' as CryptoId }));
    expect(switched).toMatchObject({ cryptoId: 'bitcoin', receive: undefined });
});

it('clears the pending quote request when the form closes', () => {
    const opened = reduce(undefined, actions.opened());
    const fetching = reduce(opened, actions.quotesFetchStarted());
    expect(fetching).toMatchObject({ isOpen: true, isFetchingQuotes: true });
    expect(reduce(fetching, actions.closed())).toMatchObject({
        isOpen: false,
        isFetchingQuotes: false,
    });
});

it('prefills the asset and receive account from the account the trade starts from', () => {
    const prefill = { key: accountKey, cryptoId: 'ethereum' as CryptoId };
    expect(reduce(undefined, tradingActions.setTradingFromPrefilledAccount(prefill))).toMatchObject(
        {
            cryptoId: 'ethereum',
            receive: { type: 'account', accountKey },
        },
    );
});

it('prefills only the receive account when the prefill has no asset', () => {
    const asset = reduce(undefined, actions.assetChanged({ cryptoId: 'bitcoin' as CryptoId }));
    const prefill = { key: accountKey, cryptoId: undefined };
    expect(reduce(asset, tradingActions.setTradingFromPrefilledAccount(prefill))).toMatchObject({
        cryptoId: 'bitcoin',
        receive: { type: 'account', accountKey },
    });
});

it('ignores a prefill without an account', () => {
    const asset = reduce(undefined, actions.assetChanged({ cryptoId: 'bitcoin' as CryptoId }));
    const prefill = { key: undefined, cryptoId: 'ethereum' as CryptoId };
    expect(reduce(asset, tradingActions.setTradingFromPrefilledAccount(prefill))).toBe(asset);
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
