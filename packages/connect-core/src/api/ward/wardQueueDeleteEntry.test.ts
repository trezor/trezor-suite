import WardQueueDeleteEntry from './wardQueueDeleteEntry';

// The discard is a pass-through, and `missing` is the field worth pinning: it comes back as an ACK,
// not as a Failure, because asking about a change that has already been published is ordinary.
const makeMethod = (payload: Record<string, unknown>, response: Record<string, unknown>) => {
    const typedCall = jest
        .fn()
        .mockResolvedValue({ type: 'WardQueueDeleteAck', message: response });
    const method = new WardQueueDeleteEntry({
        payload: { method: 'wardQueueDeleteEntry', ...payload },
    } as any);
    method.getDevice = () => ({ getCommands: () => ({ typedCall }) }) as any;

    return { method, typedCall };
};

const PARAMS = { app_id: 'example.com', identifier: 'aabb' };

describe('WardQueueDeleteEntry', () => {
    it('sends exactly app_id and identifier: a queued change only', async () => {
        const { method, typedCall } = makeMethod({ ...PARAMS, device: {} }, {});

        await method.run();

        expect(typedCall).toHaveBeenCalledWith(
            'WardQueueDeleteEntry',
            'WardQueueDeleteAck',
            PARAMS,
        );
        expect(typedCall.mock.calls[0][2].local_copy).toBeUndefined();
    });

    it('sends `localCopy` as local_copy, for any local record', async () => {
        const { method, typedCall } = makeMethod({ ...PARAMS, localCopy: true }, {});

        await method.run();

        expect(typedCall).toHaveBeenCalledWith('WardQueueDeleteEntry', 'WardQueueDeleteAck', {
            ...PARAMS,
            local_copy: true,
        });
    });

    it('refuses a localCopy that is not a boolean', () => {
        expect(() => makeMethod({ ...PARAMS, localCopy: 'yes' }, {})).toThrow('localCopy');
    });

    it('passes what was removed through', async () => {
        const { method } = makeMethod({ ...PARAMS, localCopy: true }, { removed: 'LOCAL_COPY' });

        await expect(method.run()).resolves.toEqual({ removed: 'LOCAL_COPY' });
    });

    it('passes `missing` through rather than turning it into a failure', async () => {
        const { method } = makeMethod(PARAMS, { missing: true });

        await expect(method.run()).resolves.toEqual({ missing: true });
    });
});
