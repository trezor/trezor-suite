import { restoreVerifiedProfile } from '@suite-common/message-system-core';
import { mockActionType } from '@trezor/redux-utils/mocks';

import { validJwsWithSequence10 } from './__fixtures__/messageSystemActions';
import { createRendererMessageSystemService } from './createRendererMessageSystemService';
import { messageSystemActions } from './messageSystemActions';
import { messageSystemInitialState, prepareMessageSystemReducer } from './messageSystemReducer';
import { selectActiveFeatureMessages } from './messageSystemSelectors';
import { verifyConfigJws } from './verifyConfigJws';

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
    {
        sequence: 10,
        actions: [{ message: { id: 'bad' }, conditions: [{ settings: [undefined] }] }],
    },
    { sequence: 10, actions: [{ message: { id: 'bad' }, conditions: [{ devices: [undefined] }] }] },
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

it('isolates malformed cached rules before projecting restrictions and recovering from JWS', async () => {
    const restriction = {
        message: {
            id: 'blocked',
            category: 'feature',
            feature: [{ domain: 'blocked', flag: false }],
        },
        conditions: [{ settings: [{ tor: false }] }],
    };
    const malformed = { settings: {} };
    const config = {
        sequence: 10,
        actions: [
            { message: { id: 'invalid', category: 'feature' }, conditions: [malformed] },
            restriction,
        ],
        experiments: [
            { experiment: { id: 'invalid' }, conditions: [{}, malformed] },
            { experiment: { id: 'valid' }, conditions: [] },
        ],
    };
    const loaded = reducer(undefined, {
        type: storageLoad,
        payload: {
            messageSystem: { config, currentSequence: 10, signedConfig: validJwsWithSequence10 },
        },
    });
    const publish = jest.fn();
    const renderer = createRendererMessageSystemService({
        client: {
            context: jest.fn(),
            intent: jest.fn(),
            connect: (seed, receive) => {
                expect(seed).not.toHaveProperty('config');
                receive(restoreVerifiedProfile([seed], verifyConfigJws));

                return Promise.resolve();
            },
        },
        reset: jest.fn(),
    });
    renderer.setContext({ settings: { tor: false, enabledNetworks: [] }, countryCode: null });
    await renderer.start(loaded, publish);

    expect(publish).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
            validMessages: expect.objectContaining({ feature: ['blocked'] }),
            validExperiments: ['valid'],
        }),
    );
    expect(loaded.config?.actions).toEqual([restriction]);
    expect(publish).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
            config: expect.objectContaining({ actions: [], sequence: 10 }),
            signedConfig: validJwsWithSequence10,
        }),
    );
});
