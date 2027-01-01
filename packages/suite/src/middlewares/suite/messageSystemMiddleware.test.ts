import { type Reducer, type UnknownAction, combineReducers, createReducer } from '@reduxjs/toolkit';

import { type TorState, torReducer } from '@suite/tor';
import { type DeviceReducerState, prepareDeviceReducer } from '@suite-common/device';
import { type DiscreetModeState } from '@suite-common/discreet-mode';
import {
    type GeolocationState,
    geolocationInitialState,
    geolocationReducer,
} from '@suite-common/geolocation';
import {
    type InitMessageSystemThunkDeps,
    type MessageSystemState,
    initMessageSystemThunk,
    messageSystemActions,
    prepareMessageSystemReducer,
} from '@suite-common/message-system';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type WalletSettingsRootState,
    prepareWalletSettingsReducer,
} from '@suite-common/wallet-core';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import suiteReducer, { type SuiteState } from '#src/reducers/suite/suiteReducer';

import messageSystemMiddleware from './messageSystemMiddleware';
import { mockExtraDependenciesForReducers } from '../../../mocks/mockExtraDependenciesForReducers';

const walletReducers = combineReducers({
    settings: prepareWalletSettingsReducer(mockExtraDependenciesForReducers),
});

const messageSystemReducer: Reducer<MessageSystemState, UnknownAction> =
    prepareMessageSystemReducer({
        actionTypes: { storageLoad: mockActionType('storageLoad') },
    });
const deviceReducer = prepareDeviceReducer({
    actionTypes: {
        setDeviceMetadata: mockActionType('setDeviceMetadata'),
        setDeviceMetadataPasswords: mockActionType('setDeviceMetadataPasswords'),
        storageLoad: mockActionType('storageLoad'),
    },
    reducers: {
        setDeviceMetadataPasswordsReducer: mockReducer(),
        setDeviceMetadataReducer: mockReducer(),
        storageLoadDevices: mockReducer(),
    },
});

const getInitialState = (
    messageSystem?: Partial<MessageSystemState>,
    wallet?: Partial<WalletSettingsRootState['wallet']>,
    suite?: Partial<SuiteState>,
): Pick<StoreState, 'wallet' | 'messageSystem' | 'suite' | 'geolocation'> => ({
    wallet: {
        ...walletReducers(undefined, { type: 'foo' } as any),
        ...wallet,
    },
    messageSystem: {
        ...messageSystemReducer(undefined, { type: 'foo' } as any),
        ...messageSystem,
    },
    suite: {
        ...suiteReducer(undefined, { type: 'foo' } as any),
        ...suite,
    },
    geolocation: { ...geolocationInitialState },
});

const reducer = combineReducers({
    analytics: createReducer({}, () => {}),
    wallet: walletReducers,
    messageSystem: messageSystemReducer,
    suite: suiteReducer,
    tor: torReducer,
    discreetMode: createReducer({ isActive: false }, () => {}),
    device: deviceReducer,
    geolocation: geolocationReducer,
});
type StoreState = {
    analytics: Record<string, never>;
    wallet: WalletSettingsRootState['wallet'];
    messageSystem: MessageSystemState;
    suite: SuiteState;
    tor: TorState;
    discreetMode: DiscreetModeState;
    device: DeviceReducerState;
    geolocation: GeolocationState;
};

describe('Message system middleware', () => {
    it('provides the initial context and forwards user commands to the injected client', async () => {
        const messageSystemConfig = { context: jest.fn(), connect: jest.fn(), intent: jest.fn() };
        const { store } = createTestCompositionRoot<InitMessageSystemThunkDeps, StoreState>({
            services: () => ({ messageSystemConfig }),
            reducer,
            preloadedState: getInitialState(),
            middleware: [messageSystemMiddleware],
        }).services;
        await store.dispatch(initMessageSystemThunk());
        expect(messageSystemConfig.context).toHaveBeenCalledWith(
            expect.objectContaining({ countryCode: null, device: undefined }),
        );
        const payload = { id: 'one', category: 'banner' } as const;
        store.dispatch(messageSystemActions.dismissMessage(payload));
        expect(messageSystemConfig.intent).toHaveBeenCalledWith({
            kind: 'dismissMessage',
            payload,
        });
    });
});
