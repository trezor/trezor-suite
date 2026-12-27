import { useEffect, useRef, useState } from 'react';

/**
 * Keeps keyboard focus inside a section whose buttons are swapped for others, such as "Archive"
 * turning into "Cancel" and "Confirm": the button that was pressed is gone, and without this the
 * focus would fall back to the top of the page. Nothing is focused until the step first changes,
 * so opening the panel does not pull focus here.
 */
export const useStepFocus = (step: string) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [initialStep] = useState(step);
    const [hasChanged, setHasChanged] = useState(false);

    if (!hasChanged && step !== initialStep) {
        setHasChanged(true);
    }

    useEffect(() => {
        if (hasChanged) {
            containerRef.current?.querySelector('button')?.focus({ preventScroll: true });
        }
    }, [hasChanged, step]);

    return containerRef;
};
