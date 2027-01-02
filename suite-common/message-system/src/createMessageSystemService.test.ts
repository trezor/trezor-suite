import {
    type MessageSystemServiceDeps,
    type MessageSystemState,
    createMessageSystemService,
    messageSystemInitialState,
    restoreVerifiedProfile,
} from '@suite-common/message-system-core';
import { testMocks } from '@suite-common/test-utils';

import { validJws, validJwsWithSequence10 } from './__fixtures__/messageSystemActions';
import { verifyConfigJws } from './verifyConfigJws';

const setup = () => {
    const fetchRemote = jest.fn(() => Promise.resolve(validJws));
    const stop = jest.fn();
    const deps: MessageSystemServiceDeps = {
        now: () => 1_000_000,
        isMobile: false,
        getPlatform: () => ({
            suiteEnvironment: 'desktop',
            suiteVersion: '25.1.0',
            commitHash: undefined,
            browserName: '',
            browserVersion: '',
            osName: 'linux',
            osVersion: undefined,
        }),
        schedule: () => stop,
        fetchRemote,
        bundled: validJwsWithSequence10,
        verify: verifyConfigJws,
    };
    const service = createMessageSystemService(deps);
    let snapshot = messageSystemInitialState;
    const publish = (next: MessageSystemState) => {
        snapshot = next;
    };

    return { service, deps, fetchRemote, stop, publish, read: () => snapshot };
};

describe('local message service', () => {
    it('coalesces overlapping checks and ignores a response after reset', async () => {
        const { service, fetchRemote, publish, read, stop } = setup();
        const started = service.start(messageSystemInitialState, publish);
        const pending = service.check();
        service.reset();
        await Promise.all([started, pending]);

        expect(fetchRemote).toHaveBeenCalledTimes(1);
        expect(stop).not.toHaveBeenCalled();
        expect(read().config).toBeNull();
    });

    it('serializes a restart behind an obsolete request without applying its result', async () => {
        const { service, fetchRemote, publish, read } = setup();
        fetchRemote.mockResolvedValueOnce(validJwsWithSequence10);
        const first = service.start(messageSystemInitialState, publish);
        service.reset();
        const second = service.start(messageSystemInitialState, publish);
        expect(fetchRemote).toHaveBeenCalledTimes(1);

        await Promise.all([first, second]);
        expect(fetchRemote).toHaveBeenCalledTimes(2);
        expect(read().currentSequence).toBe(1);
    });

    it('retains edited data and backfills the signed envelope at the same sequence', async () => {
        const { service, publish, read } = setup();
        const config = testMocks.getMessageSystemConfig();
        await service.start({ ...messageSystemInitialState, currentSequence: 1, config }, publish);

        expect(read().config).toBe(config);
        expect(read().signedConfig).toBe(validJws);
        expect(read().timestamp).toBe(1_000_000);
    });

    it('does not use the bundle after signature failure', async () => {
        const { service, fetchRemote, publish, read } = setup();
        fetchRemote.mockResolvedValue('invalid');
        await service.start(messageSystemInitialState, publish);

        expect(read().config).toBeNull();
        expect(read().timestamp).toBe(0);
    });

    it('keeps the existing profile when an offline bundle is too old', async () => {
        const { service, fetchRemote, publish, read } = setup();
        const config = testMocks.getMessageSystemConfig({ sequence: 11 });
        fetchRemote.mockRejectedValue(new Error('offline'));
        await service.start({ ...messageSystemInitialState, currentSequence: 11, config }, publish);

        expect(read().config).toBe(config);
        expect(read().timestamp).toBe(0);
        expect(read().signedConfig).toBeUndefined();
    });

    it('applies local mode immediately and never treats bundled data as fresh', async () => {
        const { service, fetchRemote, publish, read } = setup();
        await service.start({ ...messageSystemInitialState, configSource: 'local' }, publish);

        expect(fetchRemote).not.toHaveBeenCalled();
        expect(read().signedConfig).toBe(validJwsWithSequence10);
        expect(read().timestamp).toBe(0);
        service.send({ kind: 'setConfigSource', payload: 'remote' });
        expect(read().signedConfig).toBeUndefined();
        expect(read().config).toBeNull();
    });

    it('waits for confirmed absence and applies dismissals to the latest snapshot', async () => {
        const { service, publish, read } = setup();
        const config = testMocks.getMessageSystemConfig(undefined, {
            conditions: [{ devices: [] }],
        });
        const first = config.actions[0];
        if (!first) throw Error('Missing fixture action');
        await service.start({ ...messageSystemInitialState, config, currentSequence: 1 }, publish);
        expect(read().validMessages.banner).not.toContain(first.message.id);

        service.setContext({ settings: { enabledNetworks: [], tor: false }, countryCode: null });
        expect(read().validMessages.banner).toContain(first.message.id);
        service.send({
            kind: 'dismissMessage',
            payload: { category: 'banner', id: first.message.id },
        });
        expect(read().dismissedMessages[first.message.id]?.banner).toBe(true);
    });
});

it('fills an empty verified cache at the exact legacy floor after reconnect', async () => {
    const { service, fetchRemote, publish, read } = setup();
    fetchRemote.mockResolvedValueOnce(validJws).mockResolvedValueOnce(validJwsWithSequence10);
    await service.start({ ...messageSystemInitialState, currentSequence: 10 }, publish);
    expect(read().config).toBeNull();
    await service.check();
    expect(read().config?.sequence).toBe(10);
});

it('restores only signed content at or above the highest known sequence', () => {
    const legacy = {
        ...messageSystemInitialState,
        currentSequence: 10,
        config: testMocks.getMessageSystemConfig({ sequence: 10 }),
    };
    for (const signedConfig of [undefined, 'broken', validJws]) {
        const restored = restoreVerifiedProfile([{ ...legacy, signedConfig }], verifyConfigJws);
        expect(restored.currentSequence).toBe(10);
        expect(restored.config).toBeNull();
    }
    const restored = restoreVerifiedProfile(
        [legacy, { currentSequence: 1, signedConfig: validJwsWithSequence10 }],
        verifyConfigJws,
    );
    expect(restored.config).toMatchObject(verifyConfigJws(validJwsWithSequence10));
    expect(restored.timestamp).toBe(0);
});

it.each([undefined, 'broken', validJwsWithSequence10])(
    'recovers malformed editable data independently of the envelope %#',
    async signedConfig => {
        const { service, fetchRemote, publish, read } = setup();
        const config = testMocks.getMessageSystemConfig({ sequence: 10 });
        Reflect.deleteProperty(config, 'actions');
        fetchRemote.mockResolvedValue(validJwsWithSequence10);
        await service.start(
            {
                ...messageSystemInitialState,
                config,
                currentSequence: 10,
                signedConfig,
                timestamp: 1_000_000,
            },
            publish,
        );
        expect(fetchRemote).toHaveBeenCalledTimes(1);
        expect(read().config?.actions).toEqual([]);
        expect(read().currentSequence).toBe(10);
    },
);

it('polls sixty seconds after a one-second initial request', async () => {
    jest.useFakeTimers();
    const { service, deps, fetchRemote, publish } = setup();
    deps.now = Date.now;
    deps.schedule = (check, interval) => {
        const timer = setInterval(check, interval);

        return () => clearInterval(timer);
    };
    fetchRemote.mockImplementationOnce(
        () => new Promise(resolve => setTimeout(() => resolve(validJws), 1000)),
    );
    try {
        const started = service.start(messageSystemInitialState, publish);
        await jest.advanceTimersByTimeAsync(60999);
        await started;
        expect(fetchRemote).toHaveBeenCalledTimes(1);
        await jest.advanceTimersByTimeAsync(1);
        expect(fetchRemote).toHaveBeenCalledTimes(2);
    } finally {
        service.reset();
        jest.useRealTimers();
    }
});

it.each([5_000, 60_000])(
    'expires messages and experiments on a check after %i ms',
    async elapsed => {
        const { service, deps, publish, read, fetchRemote } = setup();
        const conditions = [
            {
                duration: {
                    from: new Date(0).toISOString(),
                    to: new Date(1_001_000).toISOString(),
                },
            },
        ];
        const config = testMocks.getMessageSystemConfig(
            {
                sequence: 1,
                experiments: [{ conditions, experiment: { id: 'temporary', groups: [] } }],
            },
            { conditions },
        );
        await service.start({ ...messageSystemInitialState, config, currentSequence: 1 }, publish);
        expect(read().validMessages.banner).toContain(config.actions[0]?.message.id);
        expect(read().validExperiments).toContain('temporary');
        deps.now = () => 1_000_000 + elapsed;
        await service.check();
        expect(fetchRemote).toHaveBeenCalledTimes(elapsed === 5_000 ? 1 : 2);
        expect(read().validMessages.banner).not.toContain(config.actions[0]?.message.id);
        expect(read().validExperiments).not.toContain('temporary');
    },
);
