import {
    type MouseEvent as ReactMouseEvent,
    type TouchEvent as ReactTouchEvent,
    type RefObject,
    useEffect,
    useEffectEvent,
    useRef,
    useState,
} from 'react';

import { exhaustive } from '@trezor/type-utils';

import { type ElementSize, useElementSizeObserver } from '../../hooks/useElementSizeObserver';

export type Direction = 'top' | 'left' | 'right' | 'bottom';
export type Directions = Direction[];
export type DisabledInterval = [number, number];

type PointerCoordinates = {
    x: number;
    y: number;
};

type DragSession = {
    direction: Direction;
    startX: number;
    startY: number;
    startWidth: number;
    startHeight: number;
};

type ClampDimensionParams = {
    value: number;
    min: number;
    max?: number;
    disabledInterval?: DisabledInterval;
};

type CalculateNextSizeParams = {
    session: DragSession;
    point: PointerCoordinates;
    currentSize: ElementSize;
    forcedWidth?: number;
    minWidth: number;
    maxWidth?: number;
    minHeight: number;
    maxHeight?: number;
    disabledWidthInterval?: DisabledInterval;
    disabledHeightInterval?: DisabledInterval;
};

type CalculatedResizeStep = {
    nextSize: ElementSize;
    reportedWidth: number;
    reportedHeight: number;
};

export type UseResizableBoxParams = {
    collapse?: boolean;
    directions: Directions;
    forcedWidth?: number;
    isLocked: boolean;
    width?: number;
    minWidth: number;
    maxWidth?: number;
    height?: number;
    minHeight: number;
    maxHeight?: number;
    disabledWidthInterval?: DisabledInterval;
    disabledHeightInterval?: DisabledInterval;
    onWidthResizeEnd?: (width: number) => void;
    onHeightResizeEnd?: (height: number) => void;
    onWidthResizeMove?: (width: number) => void;
    onHeightResizeMove?: (height: number) => void;
    onResizeStart?: (direction: Direction) => void;
    onResizeStop?: (direction: Direction | null) => void;
};

type UseResizableBoxResult = {
    containerRef: RefObject<HTMLDivElement | null>;
    activeDirection: Direction | null;
    isResizing: boolean;
    renderedWidth: number;
    renderedHeight: number | undefined;
    handleMouseDown: (direction: Direction, event: ReactMouseEvent<HTMLDivElement>) => void;
    handleTouchStart: (direction: Direction, event: ReactTouchEvent<HTMLDivElement>) => void;
};

const MINIMAL_BOX_SIZE = 1;

const clampDimension = ({ value, min, max, disabledInterval }: ClampDimensionParams): number => {
    let result = Math.max(MINIMAL_BOX_SIZE, value);

    if (disabledInterval && result > disabledInterval[0] && result < disabledInterval[1]) {
        const midpoint = (disabledInterval[0] + disabledInterval[1]) / 2;
        result = result < midpoint ? disabledInterval[0] : disabledInterval[1];
    }

    if (max !== undefined && result > max) {
        result = max;
    }

    if (result < min) {
        result = min;
    }

    return result;
};

const calculateNextSize = ({
    session,
    point,
    currentSize,
    forcedWidth,
    minWidth,
    maxWidth,
    minHeight,
    maxHeight,
    disabledWidthInterval,
    disabledHeightInterval,
}: CalculateNextSizeParams): CalculatedResizeStep => {
    switch (session.direction) {
        case 'left':
        case 'right': {
            const deltaX =
                session.direction === 'right' ? point.x - session.startX : session.startX - point.x;
            const nextWidth = clampDimension({
                value: session.startWidth + deltaX,
                min: minWidth,
                max: maxWidth,
                disabledInterval: disabledWidthInterval,
            });

            return {
                nextSize: { width: nextWidth, height: currentSize.height },
                reportedWidth: nextWidth,
                reportedHeight: currentSize.height,
            };
        }
        case 'top':
        case 'bottom': {
            const deltaY =
                session.direction === 'bottom'
                    ? point.y - session.startY
                    : session.startY - point.y;
            const nextHeight = clampDimension({
                value: session.startHeight + deltaY,
                min: minHeight,
                max: maxHeight,
                disabledInterval: disabledHeightInterval,
            });
            const effectiveCurrentWidth =
                typeof forcedWidth === 'number' ? forcedWidth : currentSize.width;

            return {
                nextSize: { width: currentSize.width, height: nextHeight },
                reportedWidth: effectiveCurrentWidth,
                reportedHeight: nextHeight,
            };
        }
        default:
            return exhaustive(session.direction);
    }
};

export const useResizableBox = ({
    collapse,
    directions,
    forcedWidth,
    isLocked,
    width,
    minWidth,
    maxWidth,
    height,
    minHeight,
    maxHeight,
    disabledWidthInterval,
    disabledHeightInterval,
    onWidthResizeEnd,
    onHeightResizeEnd,
    onWidthResizeMove,
    onHeightResizeMove,
    onResizeStart,
    onResizeStop,
}: UseResizableBoxParams): UseResizableBoxResult => {
    const initialWidth = width || minWidth;
    const initialHeight = height || minHeight;
    const hasVerticalResize = directions.includes('top') || directions.includes('bottom');
    const needsInitialWidth = initialWidth === 0;
    const needsInitialHeight = hasVerticalResize && initialHeight === 0;

    const [size, setSize] = useState<ElementSize>({
        width: initialWidth,
        height: initialHeight,
    });
    const [activeDirection, setActiveDirection] = useState<Direction | null>(null);

    const containerRef = useRef<HTMLDivElement>(null);
    const latestSizeRef = useRef<ElementSize>({
        width: initialWidth,
        height: initialHeight,
    });
    const dragSessionRef = useRef<DragSession | null>(null);
    const pendingPointRef = useRef<PointerCoordinates | null>(null);
    const rafRef = useRef<number | null>(null);

    const observedSizeRef = useElementSizeObserver({
        elementRef: containerRef,
        onInitialMeasure: measured => {
            if (!needsInitialWidth && !needsInitialHeight) {
                return;
            }

            const { current } = latestSizeRef;
            const nextWidth =
                needsInitialWidth && current.width === 0 ? measured.width : current.width;
            const nextHeight =
                needsInitialHeight && current.height === 0 ? measured.height : current.height;

            if (nextWidth === current.width && nextHeight === current.height) {
                return;
            }

            const nextSize = { width: nextWidth, height: nextHeight };
            latestSizeRef.current = nextSize;
            setSize(nextSize);
        },
    });

    const effectiveWidth = typeof forcedWidth === 'number' ? forcedWidth : size.width;
    const renderedWidth = collapse ? minWidth : effectiveWidth;
    const renderedHeight = hasVerticalResize ? size.height : undefined;
    const isResizing = activeDirection !== null;

    const applyPointerResize = useEffectEvent((point: PointerCoordinates) => {
        const session = dragSessionRef.current;
        if (!session) return;

        const step = calculateNextSize({
            session,
            point,
            currentSize: latestSizeRef.current,
            forcedWidth,
            minWidth,
            maxWidth,
            minHeight,
            maxHeight,
            disabledWidthInterval,
            disabledHeightInterval,
        });

        latestSizeRef.current = step.nextSize;
        setSize(prev =>
            prev.width === step.nextSize.width && prev.height === step.nextSize.height
                ? prev
                : step.nextSize,
        );
        onWidthResizeMove?.(step.reportedWidth);
        onHeightResizeMove?.(step.reportedHeight);
    });

    const completeResize = useEffectEvent((finishedDirection: Direction) => {
        dragSessionRef.current = null;
        onResizeStop?.(finishedDirection);
        setActiveDirection(null);
        onWidthResizeEnd?.(latestSizeRef.current.width);
        onHeightResizeEnd?.(latestSizeRef.current.height);
    });

    useEffect(() => {
        if (!activeDirection) return;

        const flushScheduledMove = () => {
            if (rafRef.current !== null) {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
            }

            const point = pendingPointRef.current;
            if (point !== null) {
                pendingPointRef.current = null;
                applyPointerResize(point);
            }
        };

        const scheduleMove = (point: PointerCoordinates) => {
            pendingPointRef.current = point;

            if (rafRef.current !== null) return;

            rafRef.current = requestAnimationFrame(() => {
                rafRef.current = null;
                const latestPoint = pendingPointRef.current;
                if (latestPoint !== null) {
                    pendingPointRef.current = null;
                    applyPointerResize(latestPoint);
                }
            });
        };

        const handleMouseMove = (event: MouseEvent) => {
            scheduleMove({ x: event.clientX, y: event.clientY });
        };

        const handleTouchMove = (event: TouchEvent) => {
            const touch = event.touches[0] ?? event.changedTouches[0];
            if (touch) {
                scheduleMove({ x: touch.clientX, y: touch.clientY });
            }
        };

        const handlePointerUp = () => {
            flushScheduledMove();
            completeResize(activeDirection);
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('touchmove', handleTouchMove);
        window.addEventListener('mouseup', handlePointerUp);
        window.addEventListener('touchend', handlePointerUp);
        window.addEventListener('touchcancel', handlePointerUp);

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('touchmove', handleTouchMove);
            window.removeEventListener('mouseup', handlePointerUp);
            window.removeEventListener('touchend', handlePointerUp);
            window.removeEventListener('touchcancel', handlePointerUp);

            if (rafRef.current !== null) {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
            }
            pendingPointRef.current = null;
        };
    }, [activeDirection]);

    const startResize = (direction: Direction, point: PointerCoordinates) => {
        if (isLocked) return;

        const observedSize = observedSizeRef.current;
        dragSessionRef.current = {
            direction,
            startX: point.x,
            startY: point.y,
            startWidth: observedSize && observedSize.width > 0 ? observedSize.width : renderedWidth,
            startHeight:
                observedSize && observedSize.height > 0 ? observedSize.height : size.height,
        };
        pendingPointRef.current = null;

        onResizeStart?.(direction);
        setActiveDirection(direction);
    };

    const handleMouseDown = (direction: Direction, event: ReactMouseEvent<HTMLDivElement>) => {
        if (event.button !== 0) return;

        startResize(direction, { x: event.clientX, y: event.clientY });
    };

    const handleTouchStart = (direction: Direction, event: ReactTouchEvent<HTMLDivElement>) => {
        const touch = event.touches[0] ?? event.changedTouches[0];
        if (!touch) return;

        startResize(direction, { x: touch.clientX, y: touch.clientY });
    };

    return {
        containerRef,
        activeDirection,
        isResizing,
        renderedWidth,
        renderedHeight,
        handleMouseDown,
        handleTouchStart,
    };
};
