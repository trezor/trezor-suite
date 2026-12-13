import { act, renderHook, waitFor } from '@testing-library/react';

import { createDeferred } from '@trezor/utils';

import { useResolvedValue } from './useResolvedValue';

describe('useResolvedValue', () => {
    it('returns a synchronous value already during the first render', () => {
        const { result } = renderHook(() => useResolvedValue(1));

        expect(result.current).toBe(1);
    });

    it('returns a synchronous value immediately after switching from a resolved promise', async () => {
        const { result, rerender } = renderHook<
            number | undefined,
            { value: number | Promise<number> }
        >(({ value }) => useResolvedValue(value), {
            initialProps: { value: Promise.resolve(1) },
        });

        await waitFor(() => {
            expect(result.current).toBe(1);
        });

        // async -> sync: the new value replaces the stale resolution without an undefined frame
        rerender({ value: 2 });
        expect(result.current).toBe(2);

        // sync -> async: back to undefined until the promise resolves
        rerender({ value: Promise.resolve(3) });
        expect(result.current).toBeUndefined();

        await waitFor(() => {
            expect(result.current).toBe(3);
        });
    });

    it('returns undefined until the promise resolves, then the value', async () => {
        const promise = Promise.resolve(1);
        const { result } = renderHook(() => useResolvedValue(promise));

        expect(result.current).toBeUndefined();

        await waitFor(() => {
            expect(result.current).toBe(1);
        });
    });

    it('returns undefined immediately when replaced by a new promise', async () => {
        const firstPromise = Promise.resolve(1);
        const { result, rerender } = renderHook(
            ({ promise }: { promise: Promise<number> }) => useResolvedValue(promise),
            { initialProps: { promise: firstPromise } },
        );

        await waitFor(() => {
            expect(result.current).toBe(1);
        });

        rerender({ promise: Promise.resolve(2) });

        expect(result.current).toBeUndefined();

        await waitFor(() => {
            expect(result.current).toBe(2);
        });
    });

    it('ignores a stale resolution that arrives after the promise changed', async () => {
        const deferredA = createDeferred<number>();
        const { result, rerender } = renderHook(
            ({ promise }: { promise: Promise<number> }) => useResolvedValue(promise),
            { initialProps: { promise: deferredA.promise } },
        );

        rerender({ promise: Promise.resolve(2) });

        await waitFor(() => {
            expect(result.current).toBe(2);
        });

        deferredA.resolve(1);
        await act(async () => {});

        expect(result.current).toBe(2);
    });

    it('keeps returning undefined when the promise rejects', async () => {
        const rejectedPromise = Promise.reject(new Error('failed'));
        const { result } = renderHook(() => useResolvedValue(rejectedPromise));

        await act(async () => {});

        expect(result.current).toBeUndefined();
    });
});
