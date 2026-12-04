import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';

import { weakRefMemoize } from './weakRefMemoize';

setFlagsFromString('--expose-gc');
const collectGarbage = runInNewContext('gc') as () => void;

// A WeakRef target stays alive until the job that created the WeakRef ends.
const collectGarbageAfterCurrentJob = async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
    collectGarbage();
};

const createItem = (symbol: string, balance?: string | null) => ({ symbol, balance });

describe('weakRefMemoize', () => {
    it('returns the same instance for equal arguments', () => {
        const getItem = weakRefMemoize(createItem);
        const first = getItem('btc', '1');

        expect(getItem('btc', '1')).toBe(first);
        expect(getItem('btc', '2')).not.toBe(first);
        expect(getItem('eth', '1')).not.toBe(first);
    });

    it('calls the function once per held key', () => {
        const func = jest.fn(createItem);
        const getItem = weakRefMemoize(func);

        getItem('btc', '1');
        getItem('btc', '1');

        expect(func).toHaveBeenCalledTimes(1);
    });

    it('keeps arguments that would join to the same text apart', () => {
        const getItem = weakRefMemoize((...parts: (string | null | undefined)[]) => ({ parts }));

        const keys = [
            getItem('a,b'),
            getItem('a', 'b'),
            getItem(null),
            getItem('null'),
            getItem(undefined),
            getItem('undefined'),
            getItem(),
        ];

        expect(new Set(keys).size).toBe(keys.length);
    });

    it('does not keep released results alive', async () => {
        const getItem = weakRefMemoize(createItem);
        const released = new WeakRef(getItem('btc', '1'));

        await collectGarbageAfterCurrentJob();

        expect(released.deref()).toBeUndefined();
        expect(getItem('btc', '1')).toEqual(createItem('btc', '1'));
    });

    it('keeps held results across garbage collection', async () => {
        const getItem = weakRefMemoize(createItem);
        const held = getItem('btc', '1');

        await collectGarbageAfterCurrentJob();

        expect(getItem('btc', '1')).toBe(held);
    });

    it('drops the entries of released results and keeps the held ones', async () => {
        const getItem = weakRefMemoize(createItem);
        const held = getItem('held');
        const releasedKeys = Array.from({ length: 63 }, (_, index) => `${index}`);
        releasedKeys.forEach(key => getItem(key));

        await collectGarbageAfterCurrentJob();

        const deleteSpy = jest.spyOn(Map.prototype, 'delete');
        // The 65th entry exceeds the minimum sweep size and triggers the sweep.
        getItem('trigger');
        const deletedKeys = deleteSpy.mock.calls.map(([key]) => key);
        deleteSpy.mockRestore();

        expect(deletedKeys).toEqual(expect.arrayContaining(releasedKeys.map(key => `"${key}"`)));
        expect(deletedKeys).not.toContain('"held"');
        expect(getItem('held')).toBe(held);
    });

    it('sweeps at the minimum size the cache is given', async () => {
        const getItem = weakRefMemoize(createItem, { minSweepSize: 2 });
        const held = getItem('held');
        getItem('released');

        await collectGarbageAfterCurrentJob();

        const deleteSpy = jest.spyOn(Map.prototype, 'delete');
        // The third entry exceeds the minimum sweep size of 2 and triggers the sweep.
        getItem('trigger');
        const deletedKeys = deleteSpy.mock.calls.map(([key]) => key);
        deleteSpy.mockRestore();

        expect(deletedKeys).toEqual(['"released"']);
        expect(getItem('held')).toBe(held);
    });
});
