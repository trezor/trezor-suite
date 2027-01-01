import { mockActionType } from '@trezor/redux-utils/mocks';

import { messageSystemActions } from './messageSystemActions';
import { messageSystemInitialState, prepareMessageSystemReducer } from './messageSystemReducer';

const storageLoad = mockActionType('storageLoad');
const reducer = prepareMessageSystemReducer({ actionTypes: { storageLoad } });

describe('message snapshot projection', () => {
    it('hydrates preferences and leaves user commands to the owner', () => {
        const state = reducer(undefined, {
            type: storageLoad,
            payload: { messageSystem: { configSource: 'local' } },
        });
        expect(state.configSource).toBe('local');
        expect(reducer(state, messageSystemActions.setConfigSource('remote'))).toBe(state);
        expect(reducer(state, messageSystemActions.snapshot(messageSystemInitialState))).toEqual(
            messageSystemInitialState,
        );
    });
});
