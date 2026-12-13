import { type RefObject, useEffect, useEffectEvent, useRef } from 'react';

export type ElementSize = {
    width: number;
    height: number;
};

export type UseElementSizeObserverParams = {
    elementRef: RefObject<HTMLElement | null>;
    onInitialMeasure?: (size: ElementSize) => void;
};

const getEntryBorderBoxSize = (entry: ResizeObserverEntry): ElementSize => {
    const borderBox = entry.borderBoxSize?.[0];

    return {
        width: borderBox?.inlineSize ?? entry.contentRect.width,
        height: borderBox?.blockSize ?? entry.contentRect.height,
    };
};

/**
 * Tracks an element's laid-out border-box size in a ref via ResizeObserver without forcing
 * synchronous layout or triggering re-renders.
 */
export const useElementSizeObserver = ({
    elementRef,
    onInitialMeasure,
}: UseElementSizeObserverParams): RefObject<ElementSize | null> => {
    const observedSizeRef = useRef<ElementSize | null>(null);
    const hasReportedInitialRef = useRef(false);
    const handleInitialMeasure = useEffectEvent((size: ElementSize) => {
        onInitialMeasure?.(size);
    });

    useEffect(() => {
        const element = elementRef.current;

        if (!element || typeof ResizeObserver === 'undefined') {
            return;
        }

        const observer = new ResizeObserver(([entry]) => {
            if (!entry) return;

            const size = getEntryBorderBoxSize(entry);
            observedSizeRef.current = size;

            if (!hasReportedInitialRef.current) {
                hasReportedInitialRef.current = true;
                handleInitialMeasure(size);
            }
        });

        observer.observe(element, { box: 'border-box' });

        return () => observer.disconnect();
    }, [elementRef]);

    return observedSizeRef;
};
