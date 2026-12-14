import { type RefObject, useRef } from 'react';

import { render } from '@testing-library/react';

import { type ElementSize, useElementSizeObserver } from './useElementSizeObserver';

type TestProbeProps = {
    onInitialMeasure?: (size: ElementSize) => void;
    onRender?: (sizeRef: RefObject<ElementSize | null>) => void;
};

const TestProbe = ({ onInitialMeasure, onRender }: TestProbeProps) => {
    const elementRef = useRef<HTMLDivElement>(null);
    const sizeRef = useElementSizeObserver({ elementRef, onInitialMeasure });
    onRender?.(sizeRef);

    return <div data-testid="observed" ref={elementRef} />;
};

const createDOMRect = (width: number, height: number): DOMRectReadOnly => ({
    x: 0,
    y: 0,
    width,
    height,
    top: 0,
    right: width,
    bottom: height,
    left: 0,
    toJSON: () => ({}),
});

describe('useElementSizeObserver', () => {
    const observe = jest.fn();
    const unobserve = jest.fn();
    const disconnect = jest.fn();
    let triggerResize: (entry: {
        borderBoxSize?: readonly ResizeObserverSize[];
        contentRect: DOMRectReadOnly;
    }) => void = () => {};

    class MockResizeObserver implements ResizeObserver {
        private callback: ResizeObserverCallback;

        constructor(callback: ResizeObserverCallback) {
            this.callback = callback;
            triggerResize = ({ borderBoxSize = [], contentRect }) => {
                this.callback(
                    [
                        {
                            borderBoxSize,
                            contentBoxSize: [],
                            devicePixelContentBoxSize: [],
                            contentRect,
                            target: document.createElement('div'),
                        },
                    ],
                    this,
                );
            };
        }

        observe = observe;
        unobserve = unobserve;
        disconnect = disconnect;
    }

    beforeEach(() => {
        jest.clearAllMocks();
        global.ResizeObserver = MockResizeObserver;
    });

    it('updates the size ref continuously without re-rendering and calls onInitialMeasure once', () => {
        let capturedRef: RefObject<ElementSize | null> | null = null;
        const onInitialMeasure = jest.fn();
        const onRender = jest.fn((sizeRef: RefObject<ElementSize | null>) => {
            capturedRef = sizeRef;
        });

        const { getByTestId, unmount } = render(
            <TestProbe onInitialMeasure={onInitialMeasure} onRender={onRender} />,
        );

        expect(observe).toHaveBeenCalledWith(getByTestId('observed'), { box: 'border-box' });
        expect(onRender).toHaveBeenCalledTimes(1);

        triggerResize({
            borderBoxSize: [{ inlineSize: 240, blockSize: 120 }],
            contentRect: createDOMRect(220, 100),
        });

        expect(capturedRef).toEqual({ current: { width: 240, height: 120 } });
        expect(onInitialMeasure).toHaveBeenCalledTimes(1);
        expect(onInitialMeasure).toHaveBeenCalledWith({ width: 240, height: 120 });

        triggerResize({
            contentRect: createDOMRect(300, 160),
        });

        expect(capturedRef).toEqual({ current: { width: 300, height: 160 } });
        expect(onInitialMeasure).toHaveBeenCalledTimes(1);
        expect(onRender).toHaveBeenCalledTimes(1);

        unmount();
        expect(disconnect).toHaveBeenCalledTimes(1);
    });
});
