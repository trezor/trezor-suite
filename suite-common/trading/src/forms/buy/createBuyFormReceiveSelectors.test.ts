import { type UnknownAction } from '@reduxjs/toolkit';
import { type BuyTrade, type CryptoId } from 'invity-api';

import { mockNetworksState } from '@suite-common/networks/mocks';
import { fiatRatesInitialState, initialWalletSettingsState } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { createMockDeps } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type BuyFormBuyInfo, type BuyFormSelectorState } from './buyFormSelectors';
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

const buyInfo: BuyFormBuyInfo = {
    country: 'CZ',
    providers: [],
    defaultAmountsOfFiatCurrencies: new Map(),
};

const createQuote = (quote: Partial<BuyTrade> = {}): BuyTrade => ({
    exchange: 'provider',
    paymentMethod: 'creditCard',
    paymentMethodName: 'Credit card',
    rate: 100_000,
    fiatStringAmount: '150',
    receiveStringAmount: '0.0015',
    ...quote,
});

type StateParams = {
    asset?: BuyFormAssetChange;
    accounts?: Account[];
    quotes?: BuyTrade[];
    formActions?: UnknownAction[];
};

const createState = ({
    asset = ethereum,
    accounts = [bitcoinAccount, ethereumAccount],
    quotes = [createQuote()],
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
                buy: { ...tradingInitialState.buy, quotes },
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
    selectBuyFormIsSubmittable,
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
            quotes: [createQuote({ tags: ['noExternalAddress'] })],
            formActions: [
                buyFormActions.externalReceiveAddressChanged({ address: externalAddress }),
            ],
        });

        expect(selectBuyFormRequestReceiveAddress(state)).toBe(externalAddress);
        expect(selectBuyFormReceiveAddress(state)).toBeUndefined();
    });
});

describe('selectBuyFormIsSubmittable', () => {
    it('is true for a ready quote and a receive address', () => {
        expect(selectBuyFormIsSubmittable(createState(), buyInfo)).toBe(true);
    });

    it.each([
        { reason: 'a receive address', state: createState({ accounts: [] }) },
        { reason: 'a quote', state: createState({ quotes: [] }) },
    ])('is false without $reason', ({ state }) => {
        expect(selectBuyFormIsSubmittable(state, buyInfo)).toBe(false);
    });
});
