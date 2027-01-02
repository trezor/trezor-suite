import { mockActionType } from '@trezor/redux-utils/mocks';

import { messageSystemActions } from './messageSystemActions';
import { messageSystemInitialState, prepareMessageSystemReducer } from './messageSystemReducer';
import { selectActiveFeatureMessages } from './messageSystemSelectors';

const storageLoad = mockActionType('storageLoad');
const reducer = prepareMessageSystemReducer({ actionTypes: { storageLoad } });

describe('message system reducer', () => {
    it('loads legacy profiles without a signed envelope or a fresh timestamp', () => {
        const config = { sequence: 10, actions: [] };
        const loaded = reducer(undefined, {
            type: storageLoad,
            payload: { messageSystem: { config, currentSequence: 10 } },
        });

        expect(loaded).toEqual({ ...messageSystemInitialState, config, currentSequence: 10 });
    });

    it('only replaces the projection when a snapshot arrives', () => {
        const snapshot = { ...messageSystemInitialState, validExperiments: ['one'] };
        const state = reducer(
            undefined,
            messageSystemActions.snapshot(snapshot, messageSystemInitialState),
        );

        expect(state).toEqual(snapshot);
        expect(reducer(state, messageSystemActions.setConfigSource('local'))).toBe(state);
    });
});

it.each([
    { sequence: 10 },
    { sequence: 10, actions: [{}] },
    { sequence: 10, actions: [], experiments: [null] },
])(
    'protects selectors before service startup and retains the signed recovery inputs %#',
    config => {
        const loaded = reducer(undefined, {
            type: storageLoad,
            payload: {
                messageSystem: {
                    config,
                    signedConfig: 'cached',
                    currentSequence: 10,
                },
            },
        });
        expect(selectActiveFeatureMessages({ messageSystem: loaded })).toEqual([]);
        expect(loaded).toMatchObject({ config: null, currentSequence: 10, signedConfig: 'cached' });
    },
);
