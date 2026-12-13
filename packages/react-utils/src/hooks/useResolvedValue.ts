import { useEffect, useState } from 'react';

/**
 * Returns a synchronous value immediately during render, or awaits a promise and returns its
 * resolved value only while `value` still matches that promise (otherwise `undefined`).
 *
 * Memoize `value` at the call site with `useMemo` when computing it during render so the same
 * promise instance is preserved across rerenders. A reused component instance (e.g. recycled
 * list cell) never renders a stale resolution, even when promises settle out of order. A
 * rejected promise is swallowed and the hook keeps returning `undefined` for that promise.
 */
export function useResolvedValue<T>(value: T | Promise<T>): T | undefined {
    const [resolved, setResolved] = useState<{ promise: Promise<T>; value: T }>();

    useEffect(() => {
        if (!(value instanceof Promise)) {
            return;
        }

        let cancelled = false;

        value.then(
            resolvedValue => {
                if (!cancelled) {
                    setResolved({ promise: value, value: resolvedValue });
                }
            },
            () => {}, // Reject → stay undefined, callers render their fallback.
        );

        return () => {
            cancelled = true;
        };
    }, [value]);

    if (!(value instanceof Promise)) {
        return value;
    }

    return resolved?.promise === value ? resolved.value : undefined;
}
