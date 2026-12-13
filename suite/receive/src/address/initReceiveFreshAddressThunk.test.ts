import { receiveActions, receiveInitialState } from '@suite-common/receive';
import { transactionsInitialState } from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import {
    type InitReceiveFreshAddressThunkState,
    initReceiveFreshAddressThunk,
} from './initReceiveFreshAddressThunk';

jest.mock('@suite/address', () => ({
    selectLabeledUnusedAddresses: () => [],
}));

const createState = (
    accounts: InitReceiveFreshAddressThunkState['wallet']['accounts'],
): InitReceiveFreshAddressThunkState =>
    ({
        wallet: {
            accounts,
            transactions: transactionsInitialState,
        },
        receive: receiveInitialState,
    }) as InitReceiveFreshAddressThunkState;

describe(initReceiveFreshAddressThunk.name, () => {
    it('dispatches setCurrentFreshAddress with the first unused address for the account', () => {
        const firstUnused = {
            address: 'bc1qfresh0',
            path: "m/84'/0'/0'/0/0",
            transfers: 0,
            balance: '0',
            sent: '0',
            received: '0',
        };
        const account = mockWalletAccount({
            symbol: asNetworkSymbol('btc'),
            addresses: {
                used: [],
                unused: [firstUnused],
                change: [],
            },
        });
        const state = createState([account]);
        const getState = () => state;
        const { actions, dispatch } = createMockDispatch({ getState, extra: undefined });

        initReceiveFreshAddressThunk({ accountKey: account.key })(dispatch, getState);

        expect(actions).toEqual([
            receiveActions.setCurrentFreshAddress({
                accountKey: account.key,
                currentFreshAddress: firstUnused,
            }),
        ]);
    });

    it('does not dispatch when the account is missing', () => {
        const account = mockWalletAccount({ symbol: asNetworkSymbol('btc') });
        const state = createState([]);
        const getState = () => state;
        const { actions, dispatch } = createMockDispatch({ getState, extra: undefined });

        initReceiveFreshAddressThunk({ accountKey: account.key })(dispatch, getState);

        expect(actions).toEqual([]);
    });
});
