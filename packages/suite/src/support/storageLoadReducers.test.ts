import { prepareSuiteSettingsReducer, suiteSettingsInitialState } from '@suite/settings';
import {
    initialWalletSettingsState,
    prepareWalletSettingsReducer,
    selectIsEvmAccountEnabled,
} from '@suite-common/wallet-core';
import { asNetworkSymbol } from '@trezor/network-module-types';

import * as STORAGE from '#src/actions/suite/constants/storageConstants';

import { storageLoadReducers } from './storageLoadReducers';

const suiteSettingsReducer = prepareSuiteSettingsReducer({
    actionTypes: { storageLoad: STORAGE.LOAD },
    reducers: { storageLoadSuiteSettings: storageLoadReducers.storageLoadSuiteSettings },
});

const { transports: _transports, ...debugWithoutTransports } = suiteSettingsInitialState.debug;

const loadDebugSettings = (storedDebug: Record<string, unknown>) =>
    suiteSettingsReducer(suiteSettingsInitialState, {
        type: STORAGE.LOAD,
        payload: { suiteSettings: { settings: { debug: storedDebug } } },
    }).debug;

describe('storageLoadSuiteSettings', () => {
    it.each<{ description: string; storedTransports: Record<string, unknown> }>([
        { description: 'lack them', storedTransports: {} },
        { description: 'hold undefined', storedTransports: { transports: undefined } },
        { description: 'hold null', storedTransports: { transports: null } },
        { description: 'hold something else', storedTransports: { transports: 'BridgeTransport' } },
    ])(
        'keeps no debug transports when the stored settings $description',
        ({ storedTransports }) => {
            const storedDebug = {
                ...debugWithoutTransports,
                ...storedTransports,
                showConnectLogs: true,
            };

            expect(loadDebugSettings(storedDebug)).toEqual({
                ...suiteSettingsInitialState.debug,
                transports: [],
                showConnectLogs: true,
            });
        },
    );

    it('keeps the debug transports the stored settings hold', () => {
        expect(
            loadDebugSettings({ ...debugWithoutTransports, transports: ['BridgeTransport'] }),
        ).toEqual({ ...suiteSettingsInitialState.debug, transports: ['BridgeTransport'] });
    });
});

describe('storageLoadWalletSettings', () => {
    const reducer = prepareWalletSettingsReducer({
        actionTypes: { storageLoad: STORAGE.LOAD },
        reducers: { storageLoadWalletSettings: storageLoadReducers.storageLoadWalletSettings },
    });
    const supportedNetworks = ['btc', 'eth', 'base', 'pol', 'etc', 'tsep'].map(asNetworkSymbol);
    const load = (enabledNetworks: string[]) =>
        reducer(initialWalletSettingsState, {
            type: STORAGE.LOAD,
            payload: {
                supportedNetworks,
                walletSettings: {
                    enabledNetworks: enabledNetworks.map(asNetworkSymbol),
                },
            },
        });

    it('expands one stored network to the full EVM group before discovery', () => {
        const settings = load(['btc', 'base']);

        expect(settings.enabledNetworks).toEqual(['btc', 'base', 'eth', 'pol']);
        expect(selectIsEvmAccountEnabled({ wallet: { settings } })).toBe(true);
    });

    it('leaves wallets without an EVM network alone', () => {
        const disabled = load(['btc', 'etc', 'tsep']);

        expect(disabled.enabledNetworks).toEqual(['btc', 'etc', 'tsep']);
        expect(selectIsEvmAccountEnabled({ wallet: { settings: disabled } })).toBe(false);
    });
});
