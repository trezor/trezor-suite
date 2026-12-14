import { StrictMode } from 'react';

import { renderHook } from '@testing-library/react';

import { useValueChangeEffect } from './useValueChangeEffect';

describe('useValueChangeEffect', () => {
    it('does not fire on initial mount', () => {
        const onChange = jest.fn();

        renderHook(() => useValueChangeEffect('initial', onChange));

        expect(onChange).not.toHaveBeenCalled();
    });

    it('does not misfire under StrictMode mount/remount when value has not changed', () => {
        const onChange = jest.fn();

        const { rerender } = renderHook(({ value }) => useValueChangeEffect(value, onChange), {
            initialProps: { value: 'btc' },
            wrapper: StrictMode,
        });

        expect(onChange).not.toHaveBeenCalled();

        rerender({ value: 'btc' });
        expect(onChange).not.toHaveBeenCalled();

        rerender({ value: 'sats' });
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith('sats', 'btc');
    });

    it('fires with (nextValue, previousValue) on each value transition', () => {
        const onChange = jest.fn();

        const { rerender } = renderHook(({ value }) => useValueChangeEffect(value, onChange), {
            initialProps: { value: 'a' },
        });

        rerender({ value: 'b' });
        rerender({ value: 'c' });
        rerender({ value: 'b' });

        expect(onChange).toHaveBeenCalledTimes(3);
        expect(onChange).toHaveBeenNthCalledWith(1, 'b', 'a');
        expect(onChange).toHaveBeenNthCalledWith(2, 'c', 'b');
        expect(onChange).toHaveBeenNthCalledWith(3, 'b', 'c');
    });

    it('reads fresh closure values without re-firing when non-trigger values change', () => {
        const observedSnapshots: Array<{
            next: number;
            previous: number;
            unrelatedLabel: string;
        }> = [];

        const { rerender } = renderHook(
            ({ value, unrelatedLabel }) =>
                useValueChangeEffect(value, (next, previous) => {
                    observedSnapshots.push({ next, previous, unrelatedLabel });
                }),
            {
                initialProps: { value: 1, unrelatedLabel: 'first' },
            },
        );

        rerender({ value: 1, unrelatedLabel: 'second' });
        rerender({ value: 1, unrelatedLabel: 'third' });

        expect(observedSnapshots).toEqual([]);

        rerender({ value: 2, unrelatedLabel: 'fourth' });

        expect(observedSnapshots).toEqual([{ next: 2, previous: 1, unrelatedLabel: 'fourth' }]);
    });

    it('uses Object.is semantics by default (NaN -> NaN does not fire, +0 -> -0 fires)', () => {
        const onChange = jest.fn();

        const { rerender } = renderHook(({ value }) => useValueChangeEffect(value, onChange), {
            initialProps: { value: Number.NaN },
            wrapper: StrictMode,
        });

        rerender({ value: Number.NaN });
        expect(onChange).not.toHaveBeenCalled();

        rerender({ value: 0 });
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenLastCalledWith(0, Number.NaN);

        rerender({ value: -0 });
        expect(onChange).toHaveBeenCalledTimes(2);
        expect(Object.is(onChange.mock.calls[1][0], -0)).toBe(true);
        expect(Object.is(onChange.mock.calls[1][1], 0)).toBe(true);
    });

    it('supports a custom isEqual comparator for structurally equal values', () => {
        const onChange = jest.fn();

        const { rerender } = renderHook(
            ({ item }) =>
                useValueChangeEffect(item, onChange, (next, previous) => next.id === previous.id),
            {
                initialProps: { item: { id: 'eth', amount: '1' } },
            },
        );

        rerender({ item: { id: 'eth', amount: '2' } });
        expect(onChange).not.toHaveBeenCalled();

        rerender({ item: { id: 'sol', amount: '2' } });
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith(
            { id: 'sol', amount: '2' },
            { id: 'eth', amount: '1' },
        );
    });
});
