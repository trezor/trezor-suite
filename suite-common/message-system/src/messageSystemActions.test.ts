import { combineReducers } from '@reduxjs/toolkit';

import { createTestCompositionRoot, testMocks } from '@suite-common/test-utils';
import { mockActionType } from '@trezor/redux-utils/mocks';

import * as fixtures from './__fixtures__/messageSystemActions';

import {
    type InitMessageSystemThunkDeps,
    type MessageSystemRootState,
    type MessageSystemState,
    createLocalMessageSystemService,
    createMessageSystemMiddleware,
    initMessageSystemThunk,
    messageSystemActions,
    messageSystemInitialState,
    messageSystemPersistedWhitelist,
    prepareMessageSystemReducer,
} from './index';

jest.mock('../files/config.v1.ts', () => ({
    jws: jest.requireActual('./__fixtures__/messageSystemActions').validJwsWithSequence10,
}));

const initStore = (initial: Partial<MessageSystemState> = {}) =>
    createTestCompositionRoot<InitMessageSystemThunkDeps, MessageSystemRootState>({
        services: () => ({
            messageSystemService: createLocalMessageSystemService({ isMobile: false }),
        }),
        preloadedState: { messageSystem: { ...messageSystemInitialState, ...initial } },
        middleware: [
            createMessageSystemMiddleware({
                selectOptions: () => ({
                    settings: { tor: false, enabledNetworks: [] },
                    countryCode: null,
                }),
            }),
        ],
        reducer: combineReducers({
            messageSystem: prepareMessageSystemReducer({
                actionTypes: { storageLoad: mockActionType('storageLoad') },
            }),
        }),
    }).services.store;

describe('message system projection', () => {
    const originalFetch = global.fetch;
    const fetch = jest.fn();

    beforeEach(() => {
        jest.useFakeTimers();
        global.fetch = fetch
            .mockReset()
            .mockResolvedValue({ ok: true, text: () => fixtures.validJws });
    });
    afterEach(() => {
        global.fetch = originalFetch;
        jest.useRealTimers();
    });

    it('projects a verified update and subsequent dismissals', async () => {
        const store = initStore();
        await store.dispatch(initMessageSystemThunk());
        expect(store.getState().messageSystem).toMatchObject({
            signedConfig: fixtures.validJws,
            currentSequence: 1,
            timestamp: Date.now(),
        });
        expect(store.getActions().some(messageSystemActions.updateValidMessages.match)).toBe(true);
        const id = fixtures.messageId1;
        store.dispatch(messageSystemActions.dismissMessage({ id, category: 'banner' }));
        store.dispatch(messageSystemActions.dismissMessage({ id, category: 'modal' }));
        expect(store.getState().messageSystem.dismissedMessages[id]).toEqual({
            banner: true,
            modal: true,
            feature: false,
            context: false,
        });
    });

    it('backfills the original signature at the same sequence without replacing edits', async () => {
        const config = { version: 1, sequence: 1, timestamp: '', actions: [] };
        const store = initStore({ currentSequence: 1, config });
        await store.dispatch(initMessageSystemThunk());
        expect(store.getState().messageSystem.signedConfig).toBe(fixtures.validJws);
        expect(store.getState().messageSystem.config).toBe(config);
        expect(messageSystemPersistedWhitelist).toContain('signedConfig');
        expect(messageSystemPersistedWhitelist).not.toContain('timestamp');

        store.dispatch(messageSystemActions.setConfigSource('local'));
        expect(store.getState().messageSystem.signedConfig).toBeUndefined();
        expect(store.getState().messageSystem.timestamp).toBe(0);
    });

    it('discards a pending response after changing the source', async () => {
        const store = initStore();
        const request = store.dispatch(initMessageSystemThunk());
        store.dispatch(messageSystemActions.setConfigSource('local'));
        await request;

        expect(store.getState().messageSystem.config).toBeNull();
        expect(store.getState().messageSystem.signedConfig).toBeUndefined();
    });

    it('restores a cached profile without delaying the remote check or losing edits', async () => {
        const config = { version: 1, sequence: 10, timestamp: '', actions: [] };
        const store = initStore({
            config,
            currentSequence: 10,
            signedConfig: fixtures.validJwsWithSequence10,
        });

        await store.dispatch(initMessageSystemThunk());

        expect(fetch).toHaveBeenCalledTimes(1);
        expect(store.getState().messageSystem.config).toBe(config);
        expect(store.getState().messageSystem.signedConfig).toBe(fixtures.validJwsWithSequence10);
        expect(store.getState().messageSystem.timestamp).toBe(0);
    });

    it('reflects experiment edits and removes the last override', async () => {
        const store = initStore();
        await store.dispatch(initMessageSystemThunk());
        const id = 'in-app';
        store.dispatch(
            messageSystemActions.addExperiment({
                conditions: [],
                experiment: { id, groups: [] },
            }),
        );
        store.dispatch(messageSystemActions.setExperimentInclusionOverride({ id, inclusion: 0 }));
        expect(store.getState().messageSystem.validExperiments).toContain(id);
        expect(store.getState().messageSystem.experimentInclusionOverrides?.[id]).toBe(0);

        store.dispatch(messageSystemActions.clearExperimentInclusionOverride(id));
        store.dispatch(messageSystemActions.removeExperiment(id));
        expect(store.getState().messageSystem.experimentInclusionOverrides).toBeUndefined();
        expect(store.getState().messageSystem.validExperiments).not.toContain(id);
    });

    it('rejects older sequences', async () => {
        const store = initStore({ currentSequence: 15 });
        await store.dispatch(initMessageSystemThunk());
        expect(store.getState().messageSystem.currentSequence).toBe(15);
        expect(store.getState().messageSystem.timestamp).toBe(0);
    });

    it('skips downloads during the fetch interval', async () => {
        await initStore({ timestamp: Date.now() }).dispatch(initMessageSystemThunk());
        expect(fetch).not.toHaveBeenCalled();
    });

    it('uses the bundled config offline without advancing freshness', async () => {
        fetch.mockRejectedValue(new Error('offline'));
        const store = initStore();
        await store.dispatch(initMessageSystemThunk());
        expect(store.getState().messageSystem).toMatchObject({
            currentSequence: 10,
            signedConfig: fixtures.validJwsWithSequence10,
            timestamp: 0,
        });
    });

    it.each([fixtures.unauthenticJws, fixtures.corruptedJws])(
        'rejects invalid input %#',
        async jws => {
            fetch.mockResolvedValue({ ok: true, text: () => jws });
            const store = initStore();
            await store.dispatch(initMessageSystemThunk());
            expect(fetch).toHaveBeenCalledTimes(1);
            expect(store.getState().messageSystem.config).toBeNull();
            expect(store.getState().messageSystem.signedConfig).toBeUndefined();
        },
    );
});

it('skips persistence for cloned snapshots until a stored value changes', () => {
    const previous = { ...messageSystemInitialState, config: testMocks.getMessageSystemConfig() };
    const next: MessageSystemState = {
        ...previous,
        config: testMocks.getMessageSystemConfig(),
        dismissedMessages: {},
        timestamp: 100,
    };
    expect(messageSystemActions.snapshot(next, previous).meta.persist).toBe(false);
    expect(messageSystemActions.snapshot({ ...next, config: null }, previous).meta.persist).toBe(
        true,
    );
    next.dismissedMessages.x = { banner: true, modal: false, context: false, feature: false };
    expect(messageSystemActions.snapshot(next, previous).meta.persist).toBe(true);
});
