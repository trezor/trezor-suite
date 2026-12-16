import { createDeferred } from './createDeferred';
import { createTryLock } from './createTryLock';

describe(createTryLock.name, () => {
    it('skips overlapping tasks while locked and returns null for dropped callers', async () => {
        const tryLock = createTryLock();
        const gate = createDeferred<string>();
        const firstTask = jest.fn(() => gate.promise);
        const secondTask = jest.fn(() => Promise.resolve('second'));

        const firstPromise = tryLock(firstTask);
        const secondResult = await tryLock(secondTask);

        expect(secondResult).toBeNull();
        expect(firstTask).toHaveBeenCalledTimes(1);
        expect(secondTask).not.toHaveBeenCalled();

        gate.resolve('first');
        await expect(firstPromise).resolves.toBe('first');
    });

    it('releases the lock after completion so a subsequent task runs', async () => {
        const tryLock = createTryLock();

        await expect(tryLock(() => Promise.resolve(1))).resolves.toBe(1);
        await expect(tryLock(() => Promise.resolve(2))).resolves.toBe(2);
    });

    it('supports synchronous tasks and releases the lock immediately after settling', async () => {
        const tryLock = createTryLock();

        await expect(tryLock(() => 'sync-value')).resolves.toBe('sync-value');
        await expect(tryLock(() => 'next-value')).resolves.toBe('next-value');
    });

    it('releases the lock when the task rejects asynchronously', async () => {
        const tryLock = createTryLock();
        const gate = createDeferred<string>();

        const firstPromise = tryLock(() => gate.promise);
        await expect(tryLock(() => Promise.resolve('skipped'))).resolves.toBeNull();

        gate.reject(new Error('async boom'));
        await expect(firstPromise).rejects.toThrow('async boom');

        await expect(tryLock(() => Promise.resolve('recovered'))).resolves.toBe('recovered');
    });

    it('releases the lock when the task throws synchronously', async () => {
        const tryLock = createTryLock();

        await expect(
            tryLock(() => {
                throw new Error('sync boom');
            }),
        ).rejects.toThrow('sync boom');

        await expect(tryLock(() => Promise.resolve('recovered'))).resolves.toBe('recovered');
    });

    it('isolates locks per lockId', async () => {
        const tryLock = createTryLock();
        const gateA = createDeferred<string>();
        const taskA2 = jest.fn(() => Promise.resolve('a2'));
        const taskB = jest.fn(() => Promise.resolve('b'));

        const promiseA1 = tryLock(() => gateA.promise, 'owner-a');
        const resultA2 = await tryLock(taskA2, 'owner-a');
        const resultB = await tryLock(taskB, 'owner-b');

        expect(resultA2).toBeNull();
        expect(taskA2).not.toHaveBeenCalled();
        expect(resultB).toBe('b');
        expect(taskB).toHaveBeenCalledTimes(1);

        gateA.resolve('a1');
        await expect(promiseA1).resolves.toBe('a1');
    });

    it('tolerates inherited Object.prototype keys as lockId', async () => {
        const tryLock = createTryLock();

        await expect(tryLock(() => Promise.resolve('ok'), 'toString')).resolves.toBe('ok');
        await expect(tryLock(() => Promise.resolve('ok'), '__proto__')).resolves.toBe('ok');
    });
});
