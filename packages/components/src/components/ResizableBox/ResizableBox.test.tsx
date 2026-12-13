import { type ReactNode } from 'react';

import { act, fireEvent, render } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';

import { ResizableBox } from './ResizableBox';
import { intermediaryTheme } from '../../config/colors';

const renderWithTheme = (children: ReactNode) =>
    render(
        <ThemeProvider theme={{ ...intermediaryTheme.light, variant: 'light' }}>
            {children}
        </ThemeProvider>,
    );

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

describe('ResizableBox', () => {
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
                const entry: ResizeObserverEntry = {
                    borderBoxSize,
                    contentBoxSize: [],
                    devicePixelContentBoxSize: [],
                    contentRect,
                    target: document.createElement('div'),
                };
                this.callback([entry], this);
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

    it('initializes zero dimensions from ResizeObserver borderBoxSize without calling getBoundingClientRect', () => {
        const rectSpy = jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect');
        const { container } = renderWithTheme(
            <ResizableBox directions={['right', 'bottom']} width={240}>
                <div>content</div>
            </ResizableBox>,
        );

        const box = container.querySelector('[data-component="ResizableBox"]');
        expect(observe).toHaveBeenCalledTimes(1);
        expect(observe).toHaveBeenCalledWith(box, { box: 'border-box' });

        act(() => {
            triggerResize({
                borderBoxSize: [{ inlineSize: 500, blockSize: 320 }],
                contentRect: createDOMRect(480, 300),
            });
        });

        // Preserves explicit width=240 while initializing missing height from borderBoxSize.
        expect(box).toHaveStyle({ width: '240px', height: '320px' });
        expect(rectSpy).not.toHaveBeenCalled();
        rectSpy.mockRestore();
    });

    it('falls back to contentRect when borderBoxSize is unavailable', () => {
        const { container } = renderWithTheme(
            <ResizableBox directions={['right', 'bottom']}>
                <div>content</div>
            </ResizableBox>,
        );

        act(() => {
            triggerResize({
                contentRect: createDOMRect(180, 220),
            });
        });

        const box = container.querySelector('[data-component="ResizableBox"]');
        expect(box).toHaveStyle({ width: '180px', height: '220px' });
    });

    it('uses observed border-box size and pointer deltas to resize without getBoundingClientRect', () => {
        const rectSpy = jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect');
        let queuedFrame: FrameRequestCallback | null = null;
        const rafSpy = jest.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
            queuedFrame = callback;

            return 1;
        });
        const cancelRafSpy = jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
            queuedFrame = null;
        });

        const onResizeStart = jest.fn();
        const onWidthResizeMove = jest.fn();
        const onWidthResizeEnd = jest.fn();
        const onResizeStop = jest.fn();

        const { container } = renderWithTheme(
            <ResizableBox
                directions={['left']}
                width={300}
                minWidth={100}
                maxWidth={450}
                onResizeStart={onResizeStart}
                onWidthResizeMove={onWidthResizeMove}
                onWidthResizeEnd={onWidthResizeEnd}
                onResizeStop={onResizeStop}
            >
                <div>content</div>
            </ResizableBox>,
        );

        // Simulate CSS layout constraining the box to 260px before drag starts.
        act(() => {
            triggerResize({
                borderBoxSize: [{ inlineSize: 260, blockSize: 400 }],
                contentRect: createDOMRect(260, 400),
            });
        });

        const leftHandle = container.querySelector('[data-direction="left"]');
        expect(leftHandle).not.toBeNull();
        if (!leftHandle) return;

        fireEvent.mouseDown(leftHandle, { clientX: 800, clientY: 100 });
        expect(onResizeStart).toHaveBeenCalledWith('left');

        // Multiple moves in one frame coalesce to the latest coordinate.
        fireEvent.mouseMove(window, { clientX: 780, clientY: 100 });
        fireEvent.mouseMove(window, { clientX: 740, clientY: 100 });
        expect(rafSpy).toHaveBeenCalledTimes(1);

        act(() => {
            queuedFrame?.(16);
            queuedFrame = null;
        });

        const box = container.querySelector('[data-component="ResizableBox"]');
        // Dragging left handle by -60px grows 260px -> 320px.
        expect(box).toHaveStyle({ width: '320px' });
        expect(onWidthResizeMove).toHaveBeenCalledTimes(1);
        expect(onWidthResizeMove).toHaveBeenCalledWith(320);

        // Releasing before the next animation frame flushes the pending move.
        fireEvent.mouseMove(window, { clientX: 710, clientY: 100 });
        fireEvent.mouseUp(window);

        expect(box).toHaveStyle({ width: '350px' });
        expect(onWidthResizeEnd).toHaveBeenCalledWith(350);
        expect(onResizeStop).toHaveBeenCalledWith('left');
        expect(rectSpy).not.toHaveBeenCalled();

        rectSpy.mockRestore();
        rafSpy.mockRestore();
        cancelRafSpy.mockRestore();
    });

    it('snaps disabled intervals and clamps touch vertical drags', () => {
        const onHeightResizeEnd = jest.fn();
        const { container } = renderWithTheme(
            <ResizableBox
                directions={['right', 'bottom']}
                width={200}
                height={100}
                minWidth={68}
                maxWidth={320}
                minHeight={80}
                maxHeight={250}
                disabledWidthInterval={[68, 190]}
                onHeightResizeEnd={onHeightResizeEnd}
            >
                <div>content</div>
            </ResizableBox>,
        );

        act(() => {
            triggerResize({
                borderBoxSize: [{ inlineSize: 200, blockSize: 100 }],
                contentRect: createDOMRect(200, 100),
            });
        });

        const rightHandle = container.querySelector('[data-direction="right"]');
        const bottomHandle = container.querySelector('[data-direction="bottom"]');
        const box = container.querySelector('[data-component="ResizableBox"]');
        if (!rightHandle || !bottomHandle) return;

        // Dragging to 120px (< midpoint 129) snaps down to 68px.
        fireEvent.mouseDown(rightHandle, { clientX: 200, clientY: 50 });
        fireEvent.mouseMove(window, { clientX: 120, clientY: 50 });
        fireEvent.mouseUp(window);
        expect(box).toHaveStyle({ width: '68px' });

        // Touch dragging bottom handle beyond maxHeight clamps to 250px.
        fireEvent.touchStart(bottomHandle, { touches: [{ clientX: 50, clientY: 100 }] });
        fireEvent.touchMove(window, { touches: [{ clientX: 50, clientY: 400 }] });
        fireEvent.touchEnd(window);
        expect(box).toHaveStyle({ height: '250px' });
        expect(onHeightResizeEnd).toHaveBeenCalledWith(250);
    });

    it('disconnects the observer on unmount', () => {
        const { unmount } = renderWithTheme(
            <ResizableBox directions={['right']} width={240}>
                <div>content</div>
            </ResizableBox>,
        );

        expect(observe).toHaveBeenCalledTimes(1);
        unmount();
        expect(disconnect).toHaveBeenCalledTimes(1);
    });
});
