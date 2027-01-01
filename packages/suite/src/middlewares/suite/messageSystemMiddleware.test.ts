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
    createLocalMessageSystemService,
    initMessageSystemThunk,
    messageSystemActions,
    prepareMessageSystemReducer,
} from '@suite-common/message-system';
import { type Action } from '@suite-common/suite-types';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type WalletSettingsRootState,
    prepareWalletSettingsReducer,
} from '@suite-common/wallet-core';
import { TRANSPORT } from '@trezor/connect';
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

const makeTestAction = (id: string): Action => ({
    message: {
        id,
        category: 'banner',
        priority: 0,
        dismissible: true,
        variant: 'info',
        content: { en: '', es: '', cs: '', de: '', fr: '', pt: '' },
    },
    conditions: [],
});

const reducer = combineReducers({
    wallet: walletReducers,
    messageSystem: messageSystemReducer,
    suite: suiteReducer,
    tor: torReducer,
    discreetMode: createReducer({ isActive: false }, () => {}),
    device: deviceReducer,
    geolocation: geolocationReducer,
});
type StoreState = {
    wallet: WalletSettingsRootState['wallet'];
    messageSystem: MessageSystemState;
    suite: SuiteState;
    tor: TorState;
    discreetMode: DiscreetModeState;
    device: DeviceReducerState;
    geolocation: GeolocationState;
};

const initStore = (
    preloadedState: Pick<StoreState, 'wallet' | 'messageSystem' | 'suite' | 'geolocation'>,
) => {
    const messageSystemService = createLocalMessageSystemService({ isMobile: false });
    const { store } = createTestCompositionRoot<InitMessageSystemThunkDeps, StoreState>({
        services: () => ({ messageSystemService }),
        reducer,
        preloadedState,
        middleware: [messageSystemMiddleware],
    }).services;

    return { store, messageSystemService };
};

describe('Message system middleware', () => {
    it('projects persisted messages and experiments with the current context', async () => {
        const first = makeTestAction('first');
        const second = makeTestAction('second');
        second.message.category = ['modal', 'context', 'banner'];
        second.conditions = [{ devices: [] }];
        const { store, messageSystemService } = initStore(
            getInitialState({
                timestamp: Date.now(),
                config: {
                    version: 1,
                    sequence: 1,
                    timestamp: '',
                    actions: [first, second],
                    experiments: [{ conditions: [], experiment: { id: 'experiment', groups: [] } }],
                },
            }),
        );

        await store.dispatch(initMessageSystemThunk());
        expect(store.getState().messageSystem.validMessages).toEqual({
            banner: ['first', 'second'],
            context: ['second'],
            modal: ['second'],
            feature: [],
        });
        expect(store.getState().messageSystem.validExperiments).toEqual(['experiment']);
        store.dispatch(messageSystemActions.removeMessage('second'));
        store.dispatch(messageSystemActions.removeMessage('first'));
        expect(store.getState().messageSystem.validMessages).toEqual({
            banner: [],
            context: [],
            modal: [],
            feature: [],
        });
        messageSystemService.reset();
    });

    it('keeps in-app messages when a verified config arrives', async () => {
        const manual = makeTestAction('manual');
        const { store, messageSystemService } = initStore(
            getInitialState({
                configSource: 'local',
                config: {
                    version: 1,
                    sequence: 1,
                    timestamp: '',
                    actions: [manual, makeTestAction('old')],
                },
                manuallyAddedMessageIds: { manual: true },
            }),
        );

        await store.dispatch(initMessageSystemThunk());

        const { messageSystem } = store.getState();
        expect(messageSystem.signedConfig).toBeDefined();
        expect(messageSystem.config?.actions[0]).toEqual(manual);
        expect(messageSystem.config?.actions.map(action => action.message.id)).not.toContain('old');
        expect(messageSystem.manuallyAddedMessageIds.manual).toBe(true);
        messageSystemService.reset();
    });
});
it('drops Bridge messages and experiments when a transport disappears', async () => {
    const conditions = [{ transport: { bridge: '*', webusbplugin: '!' } }];
    const { store, messageSystemService } = initStore(
        getInitialState(
            {
                timestamp: Date.now(),
                config: {
                    version: 1,
                    sequence: 1,
                    timestamp: '',
                    actions: [{ ...makeTestAction('bridge'), conditions }],
                    experiments: [{ conditions, experiment: { id: 'bridge', groups: [] } }],
                },
            },
            undefined,
            {
                transport: {
                    transports: [{ apiType: 'usb', type: 'BridgeTransport', version: '2.0.1' }],
                },
            },
        ),
    );
    const context = jest.spyOn(messageSystemService, 'setContext');
    await store.dispatch(initMessageSystemThunk());
    expect(store.getState().messageSystem.validExperiments).toEqual(['bridge']);
    store.dispatch({ type: TRANSPORT.ERROR, payload: { apiType: 'usb', error: 'offline' } });
    store.dispatch({ type: 'irrelevant' });
    expect(store.getState().messageSystem.validMessages.banner).toEqual([]);
    expect(store.getState().messageSystem.validExperiments).toEqual([]);
    expect(context).toHaveBeenCalledTimes(2);
    messageSystemService.reset();
});
