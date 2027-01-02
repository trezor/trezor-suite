import {
    type MessageSystemState,
    messageSystemInitialState,
    restoreVerifiedProfile,
} from '@suite-common/message-system-core';
import { testMocks } from '@suite-common/test-utils';

import { validJws, validJwsWithSequence10 } from './__fixtures__/messageSystemActions';
import {
    type RendererMessageSystemServiceDeps,
    createRendererMessageSystemService,
} from './createRendererMessageSystemService';
import { verifyConfigJws } from './verifyConfigJws';

it('keeps an offline legacy restriction across restart until signed recovery or reset', async () => {
    const config = testMocks.getMessageSystemConfig({ sequence: 10 }, { conditions: [{}] });
    const first = config.actions[0];
    if (!first) throw Error('Missing fixture');
    first.message.category = 'feature';
    first.message.feature = [{ domain: 'blocked', flag: false }];
    let saved: MessageSystemState = { ...messageSystemInitialState, currentSequence: 10, config };
    let receive = (_state: MessageSystemState) => {};
    const deps: RendererMessageSystemServiceDeps = {
        client: {
            context: jest.fn(),
            intent: jest.fn(),
            connect: (seed, publish) => {
                expect(seed).not.toHaveProperty('config');
                receive = publish;
                publish(
                    restoreVerifiedProfile(
                        [seed, { currentSequence: 1, signedConfig: validJws }],
                        verifyConfigJws,
                    ),
                );

                return Promise.resolve();
            },
        },
        reset: jest.fn(),
    };
    for (const signedConfig of [undefined, 'broken']) {
        const renderer = createRendererMessageSystemService(deps);
        await renderer.start({ ...saved, signedConfig }, state => {
            saved = state;
        });
        expect(saved.validMessages.feature).toContain(first.message.id);
        expect(saved.config?.sequence).toBe(10);
    }
    receive(
        restoreVerifiedProfile(
            [{ currentSequence: 10, signedConfig: validJwsWithSequence10 }],
            verifyConfigJws,
        ),
    );
    expect(saved.validMessages.feature).toEqual([]);
    expect(saved.signedConfig).toBe(validJwsWithSequence10);
    const renderer = createRendererMessageSystemService(deps);
    await renderer.start({ ...messageSystemInitialState, config, currentSequence: 10 }, state => {
        saved = state;
    });
    renderer.reset();
    expect(saved.config).toBeNull();
    receive({ ...messageSystemInitialState, config });
    expect(saved.config).toBeNull();
});

it('does not reconnect with the previous source before the IPC intent is reflected in Redux', async () => {
    const connect = jest.fn(() => Promise.resolve());
    const deps: RendererMessageSystemServiceDeps = {
        client: { context: jest.fn(), intent: jest.fn(), connect },
        reset: jest.fn(),
    };
    const renderer = createRendererMessageSystemService(deps);
    const previous = {
        ...messageSystemInitialState,
        currentSequence: 10,
        signedConfig: validJwsWithSequence10,
    };
    await renderer.start(previous, jest.fn());
    renderer.send({ kind: 'setConfigSource', payload: 'local' });
    await renderer.start(previous, jest.fn());
    expect(connect).toHaveBeenLastCalledWith(
        {
            configSource: 'local',
            currentSequence: 0,
            signedConfig: undefined,
            dismissedMessages: {},
        },
        expect.any(Function),
    );
});

it('projects restrictions before connecting and keeps them if IPC rejects the seed', async () => {
    const config = testMocks.getMessageSystemConfig({ sequence: 10 }, { conditions: [{}] });
    const first = config.actions[0];
    if (!first) throw Error('Missing fixture');
    first.message.category = 'feature';
    first.message.feature = [{ domain: 'blocked', flag: false }];
    const initial = { ...messageSystemInitialState, config };
    Reflect.set(initial, 'dismissedMessages', { x: { banner: true }, bad: null });
    const connect = jest.fn(() => Promise.reject(new Error('Invalid preferences')));
    const renderer = createRendererMessageSystemService({
        client: { context: jest.fn(), intent: jest.fn(), connect },
        reset: jest.fn(),
    });
    let saved: MessageSystemState = initial;
    const started = renderer.start(initial, state => {
        saved = state;
    });
    const beforeConnect = saved.validMessages.feature;
    await started;
    expect(beforeConnect).toContain(first.message.id);
    expect(saved.validMessages.feature).toContain(first.message.id);
    expect(connect).toHaveBeenCalledWith(
        {
            currentSequence: 10,
            configSource: 'remote',
            dismissedMessages: {
                x: { banner: true, modal: false, context: false, feature: false },
            },
        },
        expect.any(Function),
    );
});
