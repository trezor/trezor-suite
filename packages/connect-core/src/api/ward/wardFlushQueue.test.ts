import WardFlushQueue from './wardFlushQueue';

// The method is a thin pass-through, so what is worth pinning is the three things a caller cannot
// recover if this gets them wrong: WHICH message goes out, that BOTH acks are accepted (they are
// the two builds, not two outcomes), and that `remaining` survives -- the draining loop is written
// against it, and a host that loses it publishes one queued change and strands the rest.
const makeMethod = (
    payload: Record<string, unknown>,
    response: Record<string, unknown>,
    type = 'WardFlushQueueAck',
) => {
    const typedCall = jest.fn().mockResolvedValue({ type, message: response });
    const instance = new WardFlushQueue({
        payload: { method: 'wardFlushQueue', ...payload },
    } as any);
    instance.getDevice = () => ({ getCommands: () => ({ typedCall }) }) as any;

    return { method: instance, typedCall };
};

const LEAF_ACK = {
    entry_key: '11'.repeat(32),
    sealed_identity: '01',
    sealed_content: '01',
    counter: 5,
    auth_commit: '33'.repeat(32),
    wm_sig: '44'.repeat(64),
    remaining: 2,
};

describe('WardFlushQueue', () => {
    it('publishes the NEXT queued change when no entry is named', async () => {
        const { method, typedCall } = makeMethod({}, LEAF_ACK);

        await method.run();

        // Both fields present and undefined: the device reads "unnamed" from their absence, and
        // this method does not decide on its behalf what unnamed means.
        expect(typedCall).toHaveBeenCalledWith(
            'WardFlushQueue',
            ['WardFlushQueueAck'],
            { app_id: undefined, identifier: undefined },
        );
    });

    it('publishes a NAMED change, which is the only way a compact record can be published', async () => {
        const named = { app_id: 'example.com', identifier: 'aabb' };
        const { method, typedCall } = makeMethod(named, LEAF_ACK);

        await method.run();

        expect(typedCall).toHaveBeenCalledWith(
            'WardFlushQueue',
            ['WardFlushQueueAck'],
            named,
        );
    });

    it('passes a half-named entry through rather than second-guessing the device', async () => {
        // "Both or neither" is the DEVICE's rule, and it treats a half-named request as unnamed.
        // Enforcing that here as well would put the judgement in two places, which is how the two
        // stop agreeing -- and the disagreement would surface as a change published that the caller
        // did not ask for.
        const { method, typedCall } = makeMethod({ app_id: 'example.com' }, LEAF_ACK);

        await method.run();

        expect(typedCall).toHaveBeenCalledWith(
            'WardFlushQueue',
            ['WardFlushQueueAck'],
            { app_id: 'example.com', identifier: undefined },
        );
    });

    it('returns the leaf ack tagged, remaining included', async () => {
        const { method } = makeMethod({}, LEAF_ACK);

        await expect(method.run()).resolves.toEqual({
            type: 'WardFlushQueueAck',
            message: LEAF_ACK,
        });
    });

    it('reports an empty drain as remaining: 0 rather than as a failure', async () => {
        // Nothing was queued, so nothing was published: no transition, no claim. The caller's loop
        // ends on the zero, and an empty queue is an answer rather than an error.
        const { method } = makeMethod({}, { remaining: 0 });

        await expect(method.run()).resolves.toEqual({
            type: 'WardFlushQueueAck',
            message: { remaining: 0 },
        });
    });
});
