import WardResetApp from './wardResetApp';

// The method is a bare pass-through, so the only things worth pinning are the two that a caller
// cannot recover: that it sends NO parameters (its subject is who may use WARD, not which entry), and
// that the Success message survives -- it is the difference between "a pin was retired" and "there
// was none".
const FORGOTTEN = { message: 'WARD app forgotten' };
const UNBOUND = { message: 'No WARD app was bound' };

const makeMethod = (response: Record<string, unknown>) => {
    const typedCall = jest.fn().mockResolvedValue({ type: 'Success', message: response });
    const instance = new WardResetApp({ payload: { method: 'wardResetApp' } } as any);
    instance.getDevice = () => ({ getCommands: () => ({ typedCall }) }) as any;

    return { method: instance, typedCall };
};

describe('WardResetApp', () => {
    it('sends an empty request and expects Success', async () => {
        const { method, typedCall } = makeMethod(FORGOTTEN);

        await method.run();

        expect(typedCall).toHaveBeenCalledWith('WardResetApp', 'Success', {});
    });

    it('reports that a pin was retired', async () => {
        const { method } = makeMethod(FORGOTTEN);

        await expect(method.run()).resolves.toEqual(FORGOTTEN);
    });

    it('reports an unclaimed device as such rather than as a failure', async () => {
        // Resetting a device nobody had claimed is a legitimate thing to do -- a caller recovering a
        // lost app cannot know in advance whether a pin exists -- so it succeeds and says so.
        const { method } = makeMethod(UNBOUND);

        await expect(method.run()).resolves.toEqual(UNBOUND);
    });

    it('takes no parameters, so a caller cannot aim it at an entry', () => {
        // The wire message has no fields. A payload carrying an entry would be a caller believing
        // this revokes access to one thing rather than to WARD as a whole.
        const { method, typedCall } = makeMethod(UNBOUND);

        return method.run().then(() => {
            expect(typedCall.mock.calls[0]?.[2]).toEqual({});
        });
    });
});
