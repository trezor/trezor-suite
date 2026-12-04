import { type CryptoId } from 'invity-api';

import { type AccountKey } from '@suite-common/wallet-types';

import { buyFormActions as actions, buyFormReducer as reduce } from './buyFormSlice';

const accountKey = 'test-account' as AccountKey;

it('replaces the external address and extra field when selecting a Suite account', () => {
    const external = { address: 'external', extraField: '123' };
    const state = reduce(undefined, actions.externalReceiveAddressChanged(external));
    expect(state.receive).toEqual({ type: 'external', ...external });
    expect(reduce(state, actions.receiveAccountChanged(accountKey)).receive).toEqual({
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

    const switched = reduce(edited, actions.assetChanged('bitcoin' as CryptoId));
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
