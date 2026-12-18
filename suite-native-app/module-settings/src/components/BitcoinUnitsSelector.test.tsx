import { combineReducers } from '@reduxjs/toolkit';

import { prepareWalletSettingsReducer } from '@suite-common/wallet-core';
import { type FormState } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getSendFormDraftKey } from '@suite-common/wallet-utils';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import {
    createLightStore,
    createStaticReducer,
    fireEvent,
    renderWithStoreProvider,
} from '@suite-native/test-utils-store';
import { prepareSendFormReducer } from '@suite-native/transaction-management';
import { PROTO } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import { BitcoinUnitsSelector } from './BitcoinUnitsSelector';

const bitcoinAccount = mockWalletAccount({ symbol: asNetworkSymbol('btc') });
const ethereumAccount = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const draft = { outputs: [{ amount: '1' }] } as FormState;

const createStore = () => {
    const actionTypes = { storageLoad: mockActionType('storageLoad') };

    return createLightStore({
        reducer: {
            // What the test providers read while rendering.
            discreetMode: createStaticReducer({ isActive: false }),
            locale: createStaticReducer({ systemLocaleCode: 'en', appLocaleCode: 'system' }),
            wallet: combineReducers({
                accounts: createStaticReducer([bitcoinAccount, ethereumAccount]),
                settings: prepareWalletSettingsReducer({
                    actionTypes,
                    reducers: { storageLoadWalletSettings: mockReducer() },
                }),
                send: prepareSendFormReducer({
                    actionTypes,
                    reducers: { storageLoadFormDrafts: mockReducer() },
                }),
            }),
        },
        preloadedState: {
            wallet: {
                settings: { localCurrency: 'usd', bitcoinAmountUnit: PROTO.AmountUnit.BITCOIN },
                send: {
                    drafts: {
                        [getSendFormDraftKey(bitcoinAccount.key)]: draft,
                        [getSendFormDraftKey(ethereumAccount.key)]: draft,
                    },
                },
            },
        },
    });
};

describe('the Bitcoin units setting', () => {
    it('switches to satoshis and drops the Bitcoin send drafts, keeping the others', async () => {
        const store = createStore();
        const { getByTestId } = await renderWithStoreProvider(<BitcoinUnitsSelector />, {
            services: { store, analytics: mockNativeAnalytics() },
        });

        await fireEvent.press(getByTestId('@settings/localization/bitcoin-units-selector'));
        await fireEvent.press(getByTestId(`@select/item/${PROTO.AmountUnit.SATOSHI}`));

        const { settings, send } = store.getState().wallet;

        expect(settings.bitcoinAmountUnit).toBe(PROTO.AmountUnit.SATOSHI);
        expect(Object.keys(send.drafts)).toEqual([getSendFormDraftKey(ethereumAccount.key)]);
    });
});
