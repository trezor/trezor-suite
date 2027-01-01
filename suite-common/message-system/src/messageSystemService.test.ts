import {
    FETCH_INTERVAL_IN_MS,
    FETCH_INTERVAL_IN_MS_MOBILE,
    type MessageSystemPlatform,
    createMessageSystemService,
    getMessageSeed,
    messageSystemInitialState,
    verifyConfigJws as verifySignedConfig,
} from '@suite-common/message-system-core';
import type { Action, Experiments } from '@suite-common/suite-types';
import { verifyJws } from '@suite-common/suite-utils';

import {
    corruptedJws,
    unauthenticJws,
    validJws,
    validJwsWithSequence10,
} from './__fixtures__/messageSystemActions';

const getDefaultActionByCategory = (category: 'modal' | 'banner'): Action => ({
    message: {
        id: category,
        priority: 1,
        category,
        variant: 'info',
        dismissible: true,
        content: { en: '', cs: '', de: '', fr: '', pt: '', es: '' },
    },
    conditions: [],
});
const getDefaultExperiment = (): Experiments => ({
    experiment: { id: 'test', name: 'test', groups: [{ variant: 'A', percentage: 100 }] },
    conditions: [],
});

const platform: MessageSystemPlatform = {
    suiteEnvironment: 'desktop',
    suiteVersion: '27.1.0',
    osName: 'linux',
    osVersion: '6',
    browserName: '',
    browserVersion: '',
    commitHash: undefined,
};

const verifyConfigJws = (jws: string) => verifySignedConfig(jws, verifyJws);
const setup = (isMobile = false) => {
    let now = 10000000;
    const fetchRemote = jest.fn(() => Promise.resolve(validJws));
    const save = jest.fn();
    const cancel = jest.fn();
    const schedule = jest.fn((_check: () => Promise<void>, _interval: number) => cancel);
    const service = createMessageSystemService({
        isMobile,
        getPlatform: () => platform,
        now: () => now,
        fetchRemote,
        save,
        schedule,
        verify: verifyConfigJws,
        bundled: validJws,
    });

    return {
        service,
        fetchRemote,
        save,
        schedule,
        cancel,
        advance: (ms: number) => {
            now += ms;
        },
    };
};

describe('message system owner', () => {
    it.each([false, true])(
        'keeps one schedule after detach and reattach (mobile %s)',
        async mobile => {
            const { service, schedule, advance, fetchRemote, save } = setup(mobile);
            await service.start({});
            service.detach();
            const tick = schedule.mock.calls[0]![0];
            const interval = mobile ? FETCH_INTERVAL_IN_MS_MOBILE : FETCH_INTERVAL_IN_MS;
            advance(interval - 1);
            await tick();
            expect(fetchRemote).toHaveBeenCalledTimes(1);
            advance(1);
            fetchRemote.mockResolvedValueOnce(validJwsWithSequence10);
            await Promise.all([tick(), tick()]);
            expect(save).toHaveBeenLastCalledWith(
                expect.objectContaining({ signedConfig: validJwsWithSequence10 }),
            );
            await service.start({});
            expect(service.snapshot().currentSequence).toBe(10);
            expect(schedule).toHaveBeenCalledTimes(1);
            expect(fetchRemote).toHaveBeenCalledTimes(2);
        },
    );
    it.each([unauthenticJws, corruptedJws, validJws])(
        'rejects invalid signatures, malformed data and rollback %#',
        async jws => {
            const { service, fetchRemote } = setup();
            fetchRemote.mockResolvedValueOnce(jws);
            await service.start({ signedConfig: validJwsWithSequence10 });
            expect(service.snapshot().config?.sequence).toBe(10);
            expect(service.snapshot().timestamp).toBe(0);
        },
    );
    it('retries offline, retains the legacy floor and accepts a signed equal sequence', async () => {
        const { service, fetchRemote, schedule } = setup();
        fetchRemote.mockRejectedValueOnce(new Error());
        await service.start({ currentSequence: 10 });
        expect(service.snapshot().config).toBeNull();
        fetchRemote.mockResolvedValueOnce(validJwsWithSequence10);
        await schedule.mock.calls[0]![0]();
        expect(service.snapshot().config?.sequence).toBe(10);
    });
    it('cancels the schedule and discards late results on reset', async () => {
        const { service, save, cancel } = setup();
        const request = service.start({});
        service.reset();
        save.mockClear();
        await request;
        expect(save).not.toHaveBeenCalled();
        expect(cancel).toHaveBeenCalled();
        expect(service.snapshot().config).toBeNull();
    });
});

it('evaluates independent rules while detached without matching disconnected devices', async () => {
    const { service, schedule, save } = setup();
    await service.start({});
    const message = { ...getDefaultActionByCategory('banner'), conditions: [{}] };
    const disconnected = getDefaultActionByCategory('banner');
    disconnected.message.id = 'disconnected';
    disconnected.conditions = [{ devices: [] }];
    const experiment = getDefaultExperiment();
    service.intent({ kind: 'addMessage', payload: message });
    service.intent({ kind: 'addMessage', payload: disconnected });
    service.intent({ kind: 'addExperiment', payload: experiment });
    expect(service.snapshot().validMessages.banner).toEqual([message.message.id]);
    expect(service.snapshot().validExperiments).toEqual([experiment.experiment.id]);
    service.context({ settings: { tor: false, enabledNetworks: [] }, countryCode: null });
    expect(service.snapshot().validMessages.banner).toContain(disconnected.message.id);
    service.intent({
        kind: 'dismissMessage',
        payload: { id: message.message.id, category: 'banner' },
    });
    service.intent({
        kind: 'setExperimentInclusionOverride',
        payload: { id: experiment.experiment.id, inclusion: 0 },
    });
    service.detach();
    expect(service.snapshot().validMessages.banner).toEqual([message.message.id]);
    expect(service.snapshot().experimentInclusionOverrides?.[experiment.experiment.id]).toBe(0);
    expect(service.snapshot().dismissedMessages[message.message.id]?.banner).toBe(true);
    save.mockClear();
    await schedule.mock.calls[0]![0]();
    expect(save).not.toHaveBeenCalled();
});
it('imports only explicit additions from an unsigned legacy cache and keeps them across updates', async () => {
    const { service, fetchRemote } = setup();
    const message = getDefaultActionByCategory('banner');
    const experiment = getDefaultExperiment();
    const seed = getMessageSeed({
        ...messageSystemInitialState,
        currentSequence: 1,
        config: {
            ...verifyConfigJws(validJws),
            actions: [message, getDefaultActionByCategory('modal')],
            experiments: [experiment],
        },
        manuallyAddedMessageIds: { [message.message.id]: true },
        manuallyAddedExperimentIds: { [experiment.experiment.id]: true },
    });
    fetchRemote.mockResolvedValueOnce(validJwsWithSequence10);
    await service.start(seed);
    expect(service.snapshot().config?.actions).toEqual([message]);
    expect(service.snapshot().config?.experiments).toEqual([experiment]);
    service.intent({ kind: 'removeMessage', payload: message.message.id });
    expect(service.snapshot().manuallyAddedMessageIds).toEqual({});
    service.intent({ kind: 'setConfigSource', payload: 'local' });
    await service.check();
    expect(service.snapshot().currentSequence).toBe(1);
    expect(fetchRemote).toHaveBeenCalledTimes(1);
});

it('retains user additions across an offline upgrade with a newer unsigned sequence', async () => {
    const { service, fetchRemote } = setup();
    fetchRemote.mockRejectedValueOnce(new Error());
    const manualMessages = [getDefaultActionByCategory('banner')];
    const manualExperiments = [getDefaultExperiment()];
    await service.start({ currentSequence: 10, manualMessages, manualExperiments });
    expect(service.snapshot().config).toBeNull();
    expect(getMessageSeed(service.snapshot())).toMatchObject({ manualMessages, manualExperiments });
});
it('does not republish or persist the same signed download on a normal check', async () => {
    const { service, schedule, advance, save } = setup();
    const listener = jest.fn();
    await service.start({});
    service.subscribe(listener);
    save.mockClear();
    advance(FETCH_INTERVAL_IN_MS);
    await schedule.mock.calls[0]![0]();
    expect(save).not.toHaveBeenCalled();
    expect(listener).not.toHaveBeenCalled();
});

it('separates telemetry assignment from overrides and ranks non-dismissed messages', async () => {
    const { service } = setup();
    const high = getDefaultActionByCategory('banner');
    high.message.priority = 10;
    const low = getDefaultActionByCategory('banner');
    low.message.id = 'low';
    const experiment = getDefaultExperiment();
    experiment.experiment.groups = [
        { variant: 'A', percentage: 50 },
        { variant: 'B', percentage: 50 },
    ];
    service.context({
        settings: { tor: false, enabledNetworks: [] },
        countryCode: null,
        inclusions: { test: 70 },
    });
    await service.start({ manualMessages: [low, high], manualExperiments: [experiment] });
    expect(service.snapshot().activeMessageIds?.banner).toEqual(['banner', 'low']);
    service.intent({ kind: 'dismissMessage', payload: { id: 'banner', category: 'banner' } });
    service.intent({
        kind: 'setExperimentInclusionOverride',
        payload: { id: 'test', inclusion: 0 },
    });
    expect(service.snapshot().activeMessageIds?.banner).toEqual(['low']);
    expect(service.snapshot().assignments?.test?.variant).toBe('A');
    expect(service.snapshot().telemetryVariants).toEqual([{ id: 'test', variant: 'B' }]);
    service.detach();
    expect(service.snapshot().telemetryVariants).toEqual([]);
});
