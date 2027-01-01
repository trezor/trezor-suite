import { combineReducers } from '@reduxjs/toolkit';

import { createTestCompositionRoot } from '@suite-common/test-utils';
import { mockActionType } from '@trezor/redux-utils/mocks';

import { validJws } from './__fixtures__/messageSystemActions';

import {
    type InitMessageSystemThunkDeps,
    type MessageSystemRootState,
    createMessageSystemConfig,
    initMessageSystemThunk,
    messageSystemInitialState,
    prepareMessageSystemReducer,
} from './index';

describe('local message client', () => {
    it.each([true, false])('projects a verified download (mobile %s)', async mobile => {
        jest.useFakeTimers();
        const original = global.fetch;
        global.fetch = jest
            .fn()
            .mockResolvedValue({ ok: true, text: () => Promise.resolve(validJws) });
        try {
            const { store } = createTestCompositionRoot<
                InitMessageSystemThunkDeps,
                MessageSystemRootState
            >({
                services: () => ({ messageSystemConfig: createMessageSystemConfig(mobile) }),
                preloadedState: { messageSystem: messageSystemInitialState },
                reducer: combineReducers({
                    messageSystem: prepareMessageSystemReducer({
                        actionTypes: { storageLoad: mockActionType('storageLoad') },
                    }),
                }),
            }).services;
            await store.dispatch(initMessageSystemThunk());
            expect(store.getState().messageSystem.signedConfig).toEqual(validJws);
            expect(store.getState().messageSystem.timestamp).toBeGreaterThan(0);
        } finally {
            global.fetch = original;
            jest.useRealTimers();
        }
    });
});
