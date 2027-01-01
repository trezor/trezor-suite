import { combineReducers } from '@reduxjs/toolkit';

import { createTestCompositionRoot } from '@suite-common/test-utils';
import { mockActionType } from '@trezor/redux-utils/mocks';

import * as fixtures from './__fixtures__/messageSystemActions';

import {
    type MessageSystemRootState,
    type MessageSystemState,
    initMessageSystemThunk,
    messageSystemActions,
    messageSystemPersistedWhitelist,
    prepareMessageSystemReducer,
} from './index';

const messageSystemReducer = prepareMessageSystemReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});

const getInitialState = (state?: MessageSystemState): MessageSystemRootState => ({
    messageSystem: {
        ...messageSystemReducer(undefined, { type: 'foo' } as any),
        ...state,
    },
});

const initStore = (preloadedState: MessageSystemRootState) =>
    createTestCompositionRoot<void, MessageSystemRootState>({
        preloadedState,
        reducer: combineReducers({ messageSystem: messageSystemReducer }),
    }).services.store;

jest.mock('../files/config.v1.ts', () => {
    const { validJwsWithSequence10 } = require('./__fixtures__/messageSystemActions');

    return {
        __esModule: true,
        jws: validJwsWithSequence10,
    };
});

describe('Message system actions', () => {
    describe('init - with valid JWS', () => {
        beforeEach(() => {
            const mockFetchPromise = Promise.resolve({
                ok: true,
                text: () => Promise.resolve(fixtures.validJws),
            });
            global.fetch = jest.fn().mockImplementation(() => mockFetchPromise);
            // @ts-expect-error
            jest.spyOn(global, 'fetch').mockImplementation(() => mockFetchPromise);
        });

        it("stores the fetched config if it's sequence number is higher than the current one", async () => {
            const timestamp = 123456789;
            jest.spyOn(Date, 'now').mockImplementation(() => timestamp);

            const store = initStore({
                messageSystem: { ...getInitialState().messageSystem, currentSequence: 0 },
            });

            await store.dispatch(initMessageSystemThunk());

            const actions = store.getActions();
            expect(actions.length).toBe(5);
            const action = actions[2];
            expect(messageSystemActions.fetchSuccessUpdate.match(action)).toBe(true);
            if (messageSystemActions.fetchSuccessUpdate.match(action)) {
                expect(action.payload.config).not.toBe(undefined);
                expect(action.payload.timestamp).toBe(timestamp);
                expect(store.getState().messageSystem.signedConfig).toBe(fixtures.validJws);
            }
        });

        it("does not store the fetched config if it's sequence number is the same as the current one", async () => {
            const store = initStore({
                messageSystem: { ...getInitialState().messageSystem, currentSequence: 1 },
            });

            await store.dispatch(initMessageSystemThunk());

            const actions = store.getActions();
            expect(actions.length).toBe(5);
            expect(actions[2]?.type).toBe(messageSystemActions.fetchSuccess.type);
        });

        it('backfills the original signature at the same sequence without replacing edits', async () => {
            const config = { version: 1, sequence: 1, timestamp: '', actions: [] };
            const store = initStore({
                messageSystem: { ...getInitialState().messageSystem, currentSequence: 1, config },
            });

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
            const store = initStore(getInitialState());
            const request = store.dispatch(initMessageSystemThunk());
            store.dispatch(messageSystemActions.setConfigSource('local'));
            await request;

            expect(store.getState().messageSystem.config).toBeNull();
            expect(store.getState().messageSystem.signedConfig).toBeUndefined();
        });

        it('raises an error if sequence number of fetched config is lower than the current one', async () => {
            jest.spyOn(console, 'error').mockImplementation(() => {});

            const store = initStore({
                messageSystem: { ...getInitialState().messageSystem, currentSequence: 15 },
            });

            await store.dispatch(initMessageSystemThunk());

            const actions = store.getActions();
            expect(actions.length).toBe(5);
            expect(actions[2]?.type).toBe(messageSystemActions.fetchError.type);
            expect(console.error).toHaveBeenCalled();
        });

        it('does not init fetching process of config if stored timestamp with variance is higher than current timestamp', () => {
            const timestamp = 1600000000;
            jest.spyOn(Date, 'now').mockImplementation(() => timestamp - 1000);

            const store = initStore({
                messageSystem: { ...getInitialState().messageSystem, timestamp },
            });

            store.dispatch(initMessageSystemThunk());

            expect(global.fetch).not.toHaveBeenCalled();
        });

        it('fetches local jws if the remote one errors', async () => {
            jest.spyOn(console, 'error').mockImplementation(() => {});

            global.fetch = jest.fn().mockImplementationOnce(() => undefined);

            const store = initStore({
                messageSystem: { ...getInitialState().messageSystem, currentSequence: 1 },
            });

            await store.dispatch(initMessageSystemThunk());

            const actions = store.getActions();
            expect(actions.length).toBe(5);
            const action = actions[2];
            expect(messageSystemActions.fetchSuccessUpdate.match(action)).toBe(true);
            if (messageSystemActions.fetchSuccessUpdate.match(action)) {
                expect(action.payload.config).not.toBe(undefined);
                expect(action.payload.config.sequence).toBe(10);
                expect(store.getState().messageSystem.signedConfig).toBe(
                    fixtures.validJwsWithSequence10,
                );
                expect(action.payload.timestamp).toBe(0);
            }

            expect(console.error).toHaveBeenCalled();
        });
    });

    describe('init - with invalid JWS', () => {
        beforeEach(() => {
            jest.spyOn(console, 'error').mockImplementation(() => {});
        });

        it('raises an error if fetched jws signature is invalid', async () => {
            const mockFetchPromise = Promise.resolve({
                ok: true,
                text: () => Promise.resolve(fixtures.unauthenticJws),
            });
            global.fetch = jest.fn().mockImplementation(() => mockFetchPromise);

            const store = initStore({
                messageSystem: { ...getInitialState().messageSystem, currentSequence: 0 },
            });

            await store.dispatch(initMessageSystemThunk());

            const actions = store.getActions();
            expect(actions.length).toBe(5);
            expect(actions[2]?.type).toBe(messageSystemActions.fetchError.type);
            expect(console.error).toHaveBeenCalled();
        });

        it('raises an error if fetched jws is invalid', async () => {
            const mockFetchPromise = Promise.resolve({
                ok: true,
                text: () => Promise.resolve(fixtures.corruptedJws),
            });
            global.fetch = jest.fn().mockImplementation(() => mockFetchPromise);

            const store = initStore({
                messageSystem: { ...getInitialState().messageSystem, currentSequence: 1 },
            });

            await store.dispatch(initMessageSystemThunk());

            const actions = store.getActions();
            expect(actions.length).toBe(5);
            expect(actions[2]?.type).toBe(messageSystemActions.fetchError.type);
            expect(console.error).toHaveBeenCalled();
        });
    });

    it('updateValidMessages', () => {
        const store = initStore(getInitialState());

        const bannerMessages = [fixtures.messageId1, fixtures.messageId2, fixtures.messageId3];
        const contextMessages = [fixtures.messageId2];
        const modalMessages = [fixtures.messageId1];
        const featureMessages = [fixtures.messageId3];

        const payload = {
            banner: [fixtures.messageId1, fixtures.messageId2, fixtures.messageId3],
            context: [fixtures.messageId2],
            modal: [fixtures.messageId1],
            feature: [fixtures.messageId3],
        };

        store.dispatch(messageSystemActions.updateValidMessages(payload));

        expect(store.getState().messageSystem.validMessages.banner.length).toEqual(
            bannerMessages.length,
        );
        expect(store.getState().messageSystem.validMessages.context.length).toEqual(
            contextMessages.length,
        );
        expect(store.getState().messageSystem.validMessages.modal.length).toEqual(
            modalMessages.length,
        );
        expect(store.getState().messageSystem.validMessages.feature.length).toEqual(
            featureMessages.length,
        );

        expect(store.getState().messageSystem.validMessages.banner).toEqual(bannerMessages);
        expect(store.getState().messageSystem.validMessages.context).toEqual(contextMessages);
        expect(store.getState().messageSystem.validMessages.modal).toEqual(modalMessages);
        expect(store.getState().messageSystem.validMessages.feature).toEqual(featureMessages);
    });

    it('dismissMessage', () => {
        const store = initStore(getInitialState());

        store.dispatch(
            messageSystemActions.dismissMessage({ id: fixtures.messageId1, category: 'banner' }),
        );

        expect(Object.keys(store.getState().messageSystem.dismissedMessages).length).toEqual(1);

        expect(store.getState().messageSystem.dismissedMessages[fixtures.messageId1]).toEqual({
            banner: true,
            context: false,
            modal: false,
            feature: false,
        });

        store.dispatch(
            messageSystemActions.dismissMessage({ id: fixtures.messageId1, category: 'modal' }),
        );
        expect(Object.keys(store.getState().messageSystem.dismissedMessages).length).toEqual(1);

        store.dispatch(
            messageSystemActions.dismissMessage({ id: fixtures.messageId2, category: 'context' }),
        );
        expect(Object.keys(store.getState().messageSystem.dismissedMessages).length).toEqual(2);

        expect(store.getState().messageSystem.dismissedMessages[fixtures.messageId1]).toEqual({
            banner: true,
            context: false,
            modal: true,
            feature: false,
        });
        expect(store.getState().messageSystem.dismissedMessages[fixtures.messageId2]).toEqual({
            banner: false,
            context: true,
            modal: false,
            feature: false,
        });
    });

    it('updateValidExperiments', () => {
        const store = initStore(getInitialState());

        const payload = [fixtures.experimentId1];

        store.dispatch(messageSystemActions.updateValidExperiments(payload));

        expect(store.getState().messageSystem.validExperiments).toEqual(payload);
    });
});
