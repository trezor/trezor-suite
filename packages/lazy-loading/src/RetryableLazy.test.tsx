import { act, render, screen } from '@testing-library/react';

import { RetryableLazy } from './RetryableLazy';
import { createRetryableLazy } from './createRetryableLazy';

type GreetingProps = {
    name: string;
};

const Greeting = ({ name }: GreetingProps) => <p>Hello {name}</p>;

const settleLoad = () => act(() => new Promise(resolve => setTimeout(resolve, 0)));

describe(RetryableLazy.name, () => {
    let warn: jest.SpyInstance;

    beforeEach(() => {
        warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
        warn.mockRestore();
    });

    it('shows loadingFallback while suspended and renders the loaded component', async () => {
        let resolveImport: ((mod: { default: typeof Greeting }) => void) | undefined;
        const loader = createRetryableLazy(
            () =>
                new Promise<{ default: typeof Greeting }>(resolve => {
                    resolveImport = resolve;
                }),
        );

        render(
            <RetryableLazy
                loader={loader}
                componentProps={{ name: 'Satoshi' }}
                loadingFallback={<p>Loading...</p>}
                errorFallback={<p>Fallback</p>}
            />,
        );

        expect(screen.getByText('Loading...')).not.toBeNull();

        resolveImport?.({ default: Greeting });
        await settleLoad();

        expect(screen.getByText('Hello Satoshi')).not.toBeNull();
        expect(screen.queryByText('Loading...')).toBeNull();
    });

    it('renders errorFallback once per mount across re-renders and retries on the next mount', async () => {
        let shouldFail = true;
        let attempts = 0;

        const loader = createRetryableLazy(() => {
            attempts++;
            if (shouldFail) {
                return Promise.reject(new Error('Chunk failed'));
            }

            return Promise.resolve({ default: Greeting });
        });

        const { rerender, unmount } = render(
            <RetryableLazy
                loader={loader}
                componentProps={{ name: 'v1' }}
                errorFallback={<p>Plain v1</p>}
            />,
        );
        await settleLoad();

        expect(screen.getByText('Plain v1')).not.toBeNull();
        expect(attempts).toBe(1);

        rerender(
            <RetryableLazy
                loader={loader}
                componentProps={{ name: 'v2' }}
                errorFallback={<p>Plain v2</p>}
            />,
        );
        await settleLoad();

        expect(screen.getByText('Plain v2')).not.toBeNull();
        expect(attempts).toBe(1);

        unmount();

        shouldFail = false;
        render(
            <RetryableLazy
                loader={loader}
                componentProps={{ name: 'Satoshi' }}
                errorFallback={<p>Plain Satoshi</p>}
            />,
        );
        await settleLoad();

        expect(screen.getByText('Hello Satoshi')).not.toBeNull();
        expect(attempts).toBe(2);
    });

    it('re-arms once for mounts that share a failed load, and a stale failure keeps the successful retry', async () => {
        let shouldFail = true;
        let attempts = 0;

        const loader = createRetryableLazy(() => {
            attempts++;
            if (shouldFail) {
                return Promise.reject(new Error('Chunk failed'));
            }

            return Promise.resolve({ default: Greeting });
        });

        const renderFailedPair = (suffix: string) => (
            <>
                <RetryableLazy
                    loader={loader}
                    componentProps={{ name: 'A' }}
                    errorFallback={<p>Plain A{suffix}</p>}
                />
                <RetryableLazy
                    loader={loader}
                    componentProps={{ name: 'B' }}
                    errorFallback={<p>Plain B{suffix}</p>}
                />
            </>
        );

        const failedLazy = loader.getComponent();
        const failedPair = render(renderFailedPair(''));
        await settleLoad();

        // One download for both mounts, each with its own fallback, and one replacement wrapper.
        expect(attempts).toBe(1);
        expect(screen.getByText('Plain A')).not.toBeNull();
        expect(screen.getByText('Plain B')).not.toBeNull();
        const retryLazy = loader.getComponent();
        expect(retryLazy).not.toBe(failedLazy);

        shouldFail = false;
        render(<RetryableLazy loader={loader} componentProps={{ name: 'Satoshi' }} />);
        await settleLoad();

        expect(screen.getByText('Hello Satoshi')).not.toBeNull();
        expect(attempts).toBe(2);

        // Re-rendering the failed pair re-runs their re-arm with the stale wrapper.
        failedPair.rerender(renderFailedPair(' again'));
        await settleLoad();

        expect(screen.getByText('Plain A again')).not.toBeNull();
        expect(loader.getComponent()).toBe(retryLazy);

        // So the next mount renders the loaded component at once, without another download.
        render(
            <RetryableLazy
                loader={loader}
                componentProps={{ name: 'Nakamoto' }}
                loadingFallback={<p>Loading...</p>}
            />,
        );

        expect(screen.getByText('Hello Nakamoto')).not.toBeNull();
        expect(screen.queryByText('Loading...')).toBeNull();
        expect(attempts).toBe(2);
    });

    it('warns with the load error when it falls back', async () => {
        const error = new Error('Chunk failed');
        const loader = createRetryableLazy<typeof Greeting>(() => Promise.reject(error));

        render(<RetryableLazy loader={loader} componentProps={{ name: 'Satoshi' }} />);
        await settleLoad();

        expect(warn).toHaveBeenCalledWith('Lazy loading failed:', error);
    });

    it('defaults to null fallbacks when omitted', async () => {
        const loader = createRetryableLazy<typeof Greeting>(() =>
            Promise.reject(new Error('Chunk failed')),
        );

        const { container } = render(
            <RetryableLazy loader={loader} componentProps={{ name: 'Satoshi' }} />,
        );
        await settleLoad();

        expect(container.firstChild).toBeNull();
    });
});
