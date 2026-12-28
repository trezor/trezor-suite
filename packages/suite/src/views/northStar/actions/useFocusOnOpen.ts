import { useEffect, useRef } from 'react';

const FIRST_CONTROL = 'input:not([disabled]), button:not([disabled])';

/**
 * Puts the keyboard inside a dialog step when it opens: on its first control, or, when the step
 * is only text to read, on the step itself so a screen reader starts reading it. The element the
 * returned ref goes to needs `tabIndex={-1}` for the second case.
 */
export const useFocusOnOpen = <TElement extends HTMLElement>() => {
    const containerRef = useRef<TElement>(null);

    useEffect(() => {
        const container = containerRef.current;

        (container?.querySelector<HTMLElement>(FIRST_CONTROL) ?? container)?.focus();
    }, []);

    return containerRef;
};
