import { type UnknownAction } from '@reduxjs/toolkit';
import { type CryptoId } from 'invity-api';

import { mockNetworksState } from '@suite-common/networks/mocks';
import { fiatRatesInitialState, initialWalletSettingsState } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { createMockDeps } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type BuyFormSelectorState } from './buyFormSelectors';
import { type BuyFormAssetChange, buyFormActions, buyFormReducer } from './buyFormSlice';
import {
    type BuyFormReceiveSelectorsDeps,
    createBuyFormReceiveSelectors,
} from './createBuyFormReceiveSelectors';
import { initialState as tradingInitialState } from '../../reducers/tradingCommonReducer';

const bitcoin: BuyFormAssetChange = { cryptoId: 'bitcoin' as CryptoId, cryptoDecimals: 8 };
const ethereum: BuyFormAssetChange = { cryptoId: 'ethereum' as CryptoId, cryptoDecimals: 18 };
const externalAddress = 'externalAddress';

const bitcoinAccount = mockWalletAccount({ symbol: asNetworkSymbol('btc') });
const ethereumAccount = mockWalletAccount({ symbol: asNetworkSymbol('eth') });

type StateParams = {
    asset?: BuyFormAssetChange;
    accounts?: Account[];
    formActions?: UnknownAction[];
};

const createState = ({
    asset = ethereum,
    accounts = [bitcoinAccount, ethereumAccount],
    formActions = [],
}: StateParams = {}) =>
    ({
        tradingForms: {
            buy: [
                buyFormActions.opened(),
                buyFormActions.assetChanged(asset),
                buyFormActions.amountChanged({ amount: '150', amountInput: 'fiat' }),
                ...formActions,
            ].reduce(buyFormReducer, undefined),
        },
        wallet: {
            accounts,
            trading: {
                ...tradingInitialState,
                buy: tradingInitialState.buy,
            },
            settings: initialWalletSettingsState,
            fiat: fiatRatesInitialState,
        },
        device: { selectedDevice: { state: { staticSessionId: ethereumAccount.deviceState } } },
        networks: mockNetworksState([asNetworkSymbol('btc'), asNetworkSymbol('eth')]),
        tokenDefinitions: {},
    }) as unknown as BuyFormSelectorState;

const {
    selectBuyFormReceiveAccounts,
    selectBuyFormRequestReceiveAddress,
    selectBuyFormReceiveAddress,
} = createBuyFormReceiveSelectors(
    createMockDeps<BuyFormReceiveSelectorsDeps<BuyFormSelectorState>>({
        selectWalletSelectedAccountKey: () => undefined,
        selectIsDebugModeActive: () => false,
    }),
);

describe('selectBuyFormReceiveAccounts', () => {
    it.each([
        { asset: bitcoin, account: bitcoinAccount },
        { asset: ethereum, account: ethereumAccount },
    ])('offers only the accounts of the $asset.cryptoId network', ({ asset, account }) => {
        expect(selectBuyFormReceiveAccounts(createState({ asset }))).toEqual([account]);
    });
});

describe('selectBuyFormReceiveAddress', () => {
    it('requests quotes with an external address, but drops it for a quote that forbids it', () => {
        const state = createState({
            formActions: [
                buyFormActions.externalReceiveAddressChanged({ address: externalAddress }),
            ],
        });

        expect(selectBuyFormRequestReceiveAddress(state)).toBe(externalAddress);
        expect(selectBuyFormReceiveAddress(state, false)).toBeUndefined();
    });
});
