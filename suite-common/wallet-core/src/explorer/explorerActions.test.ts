import { combineReducers } from '@reduxjs/toolkit';

import { createTestCompositionRoot } from '@suite-common/test-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import { explorerActions } from './explorerActions';
import {
    type ExplorerConfig,
    type ExplorerState,
    explorerInitialState,
    prepareExplorerReducer,
} from './explorerReducer';

const explorerReducer = prepareExplorerReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    reducers: { storageLoadExplorer: mockReducer() },
});
const btcSymbol = asNetworkSymbol('btc');

const initStore = (state: Partial<ExplorerConfig> = {}) =>
    createTestCompositionRoot<void, ExplorerState>({
        reducer: {
            wallet: combineReducers({
                explorer: explorerReducer,
            }),
        },
        preloadedState: {
            wallet: {
                explorer: { ...explorerInitialState, ...state },
            },
        },
    }).services.store;

describe('setExplorer', () => {
    test.each([
        { base: 'http://mempool.space', tx: 'tx', address: 'address' },
        { base: 'https://mempool.space', tx: 'transaction', address: 'address' },
        { base: 'https://mempool.space', tx: 'tx', address: 'addr' },
        { base: 'https://mempool.space', tx: 'tx', address: 'address', block: 'blocks' },
    ])('stores custom explorer', explorer => {
        const store = initStore();

        store.dispatch(
            explorerActions.setExplorer({
                symbol: btcSymbol,
                explorer,
            }),
        );

        expect(store.getState().wallet.explorer[btcSymbol]?.custom).toEqual(explorer);
    });

    test('removes stored custom explorer', () => {
        const store = initStore({
            [btcSymbol]: {
                default: { base: 'https://mempool.space', tx: 'tx', address: 'address' },
                custom: { base: 'https://mempool.space', tx: 'tx', address: 'address' },
            },
        });

        store.dispatch(explorerActions.setExplorer({ symbol: btcSymbol }));

        expect(store.getState().wallet.explorer[btcSymbol]?.custom).toEqual(undefined);
    });

    test.each([
        { base: 'https://mempool.space', tx: 'tx', address: 'address' },
        { base: 'https://mempool.space/', tx: 'tx', address: 'address' },
        { base: 'https://mempool.space', tx: ' tx/', address: 'address' },
        { base: 'https://mempool.space', tx: 'tx', address: '/address ' },
        { base: 'https://mempool.space', tx: 'tx', address: 'address', block: 'block' },
    ])('uses default explorer', explorer => {
        const store = initStore();

        store.dispatch(
            explorerActions.setExplorer({
                symbol: btcSymbol,
                explorer,
            }),
        );

        expect(store.getState().wallet.explorer[btcSymbol]?.custom).toEqual(undefined);
    });
});
