/**
 * @jest-environment jsdom
 */

import { BootstrapError } from './bootstrap-errors';

class MockBroadcastChannel {
    static instances: MockBroadcastChannel[] = [];
    name: string;
    private listeners: ((event: MessageEvent) => void)[] = [];
    postMessage = jest.fn();
    close = jest.fn();

    constructor(name: string) {
        this.name = name;
        MockBroadcastChannel.instances.push(this);
    }

    addEventListener(
        _type: string,
        listener: (event: MessageEvent) => void,
        options?: AddEventListenerOptions,
    ) {
        this.listeners.push(listener);
        options?.signal?.addEventListener('abort', () => this.removeEventListener(_type, listener));
    }

    removeEventListener(_type: string, listener: (event: MessageEvent) => void) {
        this.listeners = this.listeners.filter(l => l !== listener);
    }

    emit(data: any) {
        const event = new MessageEvent('message', { data });
        Object.defineProperty(event, 'currentTarget', { value: this });
        this.listeners.forEach(l => l(event));
    }
}

(global as any).BroadcastChannel = MockBroadcastChannel;

jest.useFakeTimers();

const setLocation = (url: string) => {
    Object.defineProperty(window, 'location', {
        value: { href: url, replace: jest.fn() },
        writable: true,
        configurable: true,
    });
};

beforeEach(() => {
    document.body.innerHTML = '';
    jest.clearAllMocks();
    jest.clearAllTimers();
    MockBroadcastChannel.instances = [];
});

const POPUP_URL = 'https://suite.trezor.io/connect-popup/';
const OWNER_ORIGIN = 'https://thirdparty.example.com';

const startHandshake = (
    origin: string = OWNER_ORIGIN,
    source: MessageEventSource | null = window.parent,
) => {
    window.dispatchEvent(
        new MessageEvent('message', {
            data: {
                type: 'channel-handshake-request',
                channel: {
                    here: '@trezor/connect-web',
                    peer: '@trezor/connect-bootstrap-iframe',
                },
            },
            origin,
            source,
        }),
    );
};

// In jsdom: window.parent === window → IFRAME_MODE = false → popup mode.
describe('bootstrap (popup mode)', () => {
    let bootstrap: () => Promise<void>;

    beforeEach(() => {
        setLocation(`${POPUP_URL}?connect-popup-req=abc123`);

        jest.isolateModules(() => {
            ({ bootstrap } = require('./bootstrap'));
        });
    });

    beforeEach(() => {
        // A popup without an opener reports null, which jsdom leaves undefined, and a test may
        // give the popup an opener.
        Object.defineProperty(window, 'opener', { value: null, configurable: true });
    });

    it('creates BroadcastChannel and redirects on successful handshake', async () => {
        const promise = bootstrap();

        const { instances } = MockBroadcastChannel;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const bc: MockBroadcastChannel = instances[0];
        expect(bc).toBeDefined();
        expect(bc.name).toBe('@trezor/connect-popup/abc123');

        // Popup announces itself, in case the iframe pinged before it was listening.
        expect(bc.postMessage).toHaveBeenCalledWith({
            type: 'channel-handshake-ready',
            channel: {
                here: '@trezor/connect-bootstrap-popup',
                peer: '@trezor/connect-bootstrap-iframe',
            },
        });

        // Bootstrap-iframe sends handshake request via BroadcastChannel.
        bc.emit({
            type: 'channel-handshake-request',
            channel: {
                here: '@trezor/connect-bootstrap-iframe',
                peer: '@trezor/connect-bootstrap-popup',
            },
            pageId: 'page-a',
        });

        await promise;

        // Confirm was sent back, addressed to the page of the iframe that asked.
        expect(bc.postMessage).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'channel-handshake-confirm',
                channel: {
                    here: '@trezor/connect-bootstrap-popup',
                    peer: '@trezor/connect-bootstrap-iframe',
                },
                pageId: 'page-a',
            }),
        );

        // BroadcastChannel closed after successful handshake.
        expect(bc.close).toHaveBeenCalled();

        // Redirects to base URL preserving original query.
        jest.advanceTimersByTime(2000);
        expect(window.location.href).toContain('connect-popup-req=abc123');
        expect(window.location.href).not.toContain('connect-popup-err');
    });

    it('ignores a handshake error reported by a window other than its opener', () => {
        const opener = {} as Window;
        const reportError = (source: MessageEventSource | null) =>
            window.dispatchEvent(
                new MessageEvent('message', {
                    data: { type: 'channel-handshake-error', error: BootstrapError.ORIGIN_MISSING },
                    source,
                }),
            );

        void bootstrap();

        // Without an opener no window may report it, nor a message without a source.
        reportError(null);
        expect(window.location.href).not.toContain('connect-popup-err');

        Object.defineProperty(window, 'opener', { value: opener, configurable: true });
        reportError(window);
        expect(window.location.href).not.toContain('connect-popup-err');

        reportError(opener);
        expect(window.location.href).toContain('connect-popup-err=origin-missing');
    });

    it('redirects with handshake-timeout error on handshake timeout', async () => {
        const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

        const promise = bootstrap();

        // No peer responds — timeout fires.
        jest.advanceTimersByTime(5000);

        await promise;

        // Redirect is delayed by 2s.
        jest.advanceTimersByTime(2000);

        expect(window.location.href).toBe(
            `${POPUP_URL}?connect-popup-err=${BootstrapError.HANDSHAKE_TIMEOUT}`,
        );

        errorSpy.mockRestore();
    });

    it('redirects with broadcast-channel-not-supported error on BC failure', async () => {
        const original = (global as any).BroadcastChannel;
        delete (global as any).BroadcastChannel;

        const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

        jest.isolateModules(() => {
            ({ bootstrap } = require('./bootstrap'));
        });

        await bootstrap();

        jest.advanceTimersByTime(2000);

        expect(window.location.href).toBe(
            `${POPUP_URL}?connect-popup-err=${BootstrapError.ENV_NOT_SUPPORTED}`,
        );

        errorSpy.mockRestore();
        (global as any).BroadcastChannel = original;
    });
});

describe('bootstrap (iframe mode)', () => {
    let bootstrap: () => Promise<void>;
    const registeredListeners: EventListener[] = [];

    const mockParentWindow = { postMessage: jest.fn(), origin: OWNER_ORIGIN };

    const getHandshakeRequest = (bc: MockBroadcastChannel) =>
        bc.postMessage.mock.calls
            .map(([message]) => message)
            .find(message => message.type === 'channel-handshake-request');

    beforeEach(() => {
        setLocation(`${POPUP_URL}?connect-popup-req=abc123`);

        // Make window.parent !== window → IFRAME_MODE = true.
        Object.defineProperty(window, 'parent', {
            value: mockParentWindow,
            writable: true,
            configurable: true,
        });

        (document as any).requestStorageAccess = jest.fn();

        const origAdd = window.addEventListener.bind(window);
        jest.spyOn(window, 'addEventListener').mockImplementation(
            (type: string, listener: EventListenerOrEventListenerObject, ...rest: any[]) => {
                if (type === 'message') registeredListeners.push(listener as EventListener);
                origAdd(type, listener, ...rest);
            },
        );

        jest.isolateModules(() => {
            ({ bootstrap } = require('./bootstrap'));
        });
    });

    afterEach(() => {
        registeredListeners.forEach(l => window.removeEventListener('message', l));
        registeredListeners.length = 0;
        (window.addEventListener as jest.Mock)?.mockRestore?.();

        Object.defineProperty(window, 'parent', {
            value: window,
            writable: true,
            configurable: true,
        });
    });

    it('rejects handshake when origin is missing', async () => {
        bootstrap();
        startHandshake('null');

        await jest.advanceTimersByTimeAsync(0);

        expect(mockParentWindow.postMessage).toHaveBeenCalledWith(
            { type: 'channel-handshake-error', error: 'origin-missing' },
            '*',
        );
    });

    it('completes full handshake flow and starts forwarding', async () => {
        const fakeBc = new MockBroadcastChannel('test');
        (document as any).requestStorageAccess = jest.fn().mockResolvedValue({
            BroadcastChannel: () => fakeBc,
        });

        const promise = bootstrap();
        startHandshake();

        await jest.advanceTimersByTimeAsync(0);

        // Bootstrap-popup confirms via BroadcastChannel.
        fakeBc.emit({
            type: 'channel-handshake-confirm',
            channel: {
                here: '@trezor/connect-bootstrap-popup',
                peer: '@trezor/connect-bootstrap-iframe',
            },
        });

        await promise;

        // Owner handshake confirmed to 3rd-party host via window.parent.
        expect(mockParentWindow.postMessage).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'channel-handshake-confirm' }),
            OWNER_ORIGIN,
        );
    });

    it('ignores a handshake request from a window other than its parent', async () => {
        const fakeBc = new MockBroadcastChannel('test');
        const requestStorageAccess = jest.fn().mockResolvedValue({
            BroadcastChannel: () => fakeBc,
        });
        (document as any).requestStorageAccess = requestStorageAccess;
        const anotherWindow = {} as Window;

        bootstrap();
        startHandshake(OWNER_ORIGIN, anotherWindow);

        await jest.advanceTimersByTimeAsync(0);

        expect(requestStorageAccess).not.toHaveBeenCalled();
        expect(mockParentWindow.postMessage).not.toHaveBeenCalled();

        // The page that embedded the iframe can still hand its channel over.
        startHandshake();

        await jest.advanceTimersByTimeAsync(0);

        expect(requestStorageAccess).toHaveBeenCalledTimes(1);
    });

    it('stamps forwarded messages with its page id and drops replies addressed to another page', async () => {
        const fakeBc = new MockBroadcastChannel('test');
        (document as any).requestStorageAccess = jest.fn().mockResolvedValue({
            BroadcastChannel: () => fakeBc,
        });

        const promise = bootstrap();
        startHandshake();

        await jest.advanceTimersByTimeAsync(0);

        fakeBc.emit({
            type: 'channel-handshake-confirm',
            channel: {
                here: '@trezor/connect-bootstrap-popup',
                peer: '@trezor/connect-bootstrap-iframe',
            },
        });

        await promise;

        const handshakeRequest = getHandshakeRequest(fakeBc);
        const pageId = handshakeRequest?.pageId;
        expect(pageId).toEqual(expect.stringMatching(/.+/));
        expect(handshakeRequest).toEqual(expect.objectContaining({ origin: OWNER_ORIGIN }));

        // A message from the page to the popup carries the page id and the origin the iframe
        // verified, whatever the page put in their place.
        fakeBc.postMessage.mockClear();
        window.dispatchEvent(
            new MessageEvent('message', {
                data: {
                    type: 'CORE_CALL',
                    channel: { here: '@trezor/connect-web', peer: '@trezor/connect-popup' },
                    pageId: 'forged-page',
                    origin: 'https://forged.example',
                },
                origin: OWNER_ORIGIN,
            }),
        );
        expect(fakeBc.postMessage).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'CORE_CALL', pageId, origin: OWNER_ORIGIN }),
        );

        // A reply addressed to another page never reaches this page's owner.
        const reply = {
            type: 'channel-handshake-confirm',
            channel: { here: '@trezor/connect-popup', peer: '@trezor/connect-web' },
        };
        mockParentWindow.postMessage.mockClear();
        fakeBc.emit({ ...reply, pageId: `${pageId}-another` });
        expect(mockParentWindow.postMessage).not.toHaveBeenCalled();

        fakeBc.emit({ ...reply, pageId });
        expect(mockParentWindow.postMessage).toHaveBeenCalledWith(
            expect.objectContaining({ type: reply.type, pageId }),
            OWNER_ORIGIN,
        );

        // A message without a page id is meant for every page on the channel.
        mockParentWindow.postMessage.mockClear();
        fakeBc.emit(reply);
        expect(mockParentWindow.postMessage).toHaveBeenCalledWith(
            expect.objectContaining({ type: reply.type }),
            OWNER_ORIGIN,
        );
    });

    it('handles requestStorageAccess failure', async () => {
        (document as any).requestStorageAccess = jest.fn().mockRejectedValue(new Error('denied'));

        const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

        bootstrap();
        startHandshake();

        await jest.advanceTimersByTimeAsync(0);

        expect(mockParentWindow.postMessage).toHaveBeenCalledWith(
            { type: 'channel-handshake-error', error: BootstrapError.STORAGE_ACCESS_DENIED },
            OWNER_ORIGIN,
        );
        expect(mockParentWindow.postMessage).not.toHaveBeenCalledWith(
            expect.objectContaining({ type: 'channel-handshake-ready' }),
            OWNER_ORIGIN,
        );

        errorSpy.mockRestore();
    });

    it('tells connect-web it is ready once storage access is granted', async () => {
        const fakeBc = new MockBroadcastChannel('test');
        (document as any).requestStorageAccess = jest.fn().mockResolvedValue({
            BroadcastChannel: () => fakeBc,
        });

        bootstrap();
        startHandshake();

        await jest.advanceTimersByTimeAsync(0);

        expect(mockParentWindow.postMessage).toHaveBeenCalledWith(
            {
                type: 'channel-handshake-ready',
                channel: {
                    here: '@trezor/connect-bootstrap-iframe',
                    peer: '@trezor/connect-web',
                },
            },
            OWNER_ORIGIN,
        );
    });

    it('retries and eventually fails when bootstrap-popup does not respond', async () => {
        const fakeBc = new MockBroadcastChannel('test');
        (document as any).requestStorageAccess = jest.fn().mockResolvedValue({
            BroadcastChannel: () => fakeBc,
        });

        const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

        bootstrap();
        startHandshake();

        await jest.advanceTimersByTimeAsync(0);

        await jest.advanceTimersByTimeAsync(7999);
        expect(errorSpy).not.toHaveBeenCalled();

        await jest.advanceTimersByTimeAsync(1);

        const { calls } = errorSpy.mock;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const firstCall: unknown[] = calls[0];
        expect(firstCall.join(' ')).toMatch('handshake-timeout');
        expect(fakeBc.close).toHaveBeenCalled();
        expect(mockParentWindow.postMessage).toHaveBeenCalledWith(
            { type: 'channel-handshake-error', error: BootstrapError.HANDSHAKE_TIMEOUT },
            OWNER_ORIGIN,
        );

        errorSpy.mockRestore();
    });

    it('does not complete its handshake on a confirmation meant for another page', async () => {
        const fakeBc = new MockBroadcastChannel('test');
        (document as any).requestStorageAccess = jest.fn().mockResolvedValue({
            BroadcastChannel: () => fakeBc,
        });

        const promise = bootstrap();
        startHandshake();

        await jest.advanceTimersByTimeAsync(0);

        // The popup confirms the handshake request of another page's iframe on the channel.
        const confirm = {
            type: 'channel-handshake-confirm',
            channel: {
                here: '@trezor/connect-bootstrap-popup',
                peer: '@trezor/connect-bootstrap-iframe',
            },
        };
        fakeBc.emit({ ...confirm, pageId: 'another-page' });

        await jest.advanceTimersByTimeAsync(0);
        expect(mockParentWindow.postMessage).not.toHaveBeenCalledWith(
            expect.objectContaining({ type: 'channel-handshake-confirm' }),
            OWNER_ORIGIN,
        );

        fakeBc.emit({ ...confirm, pageId: getHandshakeRequest(fakeBc)?.pageId });

        await promise;

        expect(mockParentWindow.postMessage).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'channel-handshake-confirm' }),
            OWNER_ORIGIN,
        );
    });

    it('completes the handshake with a popup that starts listening late', async () => {
        const fakeBc = new MockBroadcastChannel('test');
        (document as any).requestStorageAccess = jest.fn().mockResolvedValue({
            BroadcastChannel: () => fakeBc,
        });

        const promise = bootstrap();
        startHandshake();

        // A popup on a slow network is not listening for the first few seconds.
        await jest.advanceTimersByTimeAsync(6000);

        fakeBc.emit({
            type: 'channel-handshake-confirm',
            channel: {
                here: '@trezor/connect-bootstrap-popup',
                peer: '@trezor/connect-bootstrap-iframe',
            },
        });

        await promise;

        expect(mockParentWindow.postMessage).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'channel-handshake-confirm' }),
            OWNER_ORIGIN,
        );
    });

    it('pings the popup right away when it announces itself', async () => {
        const fakeBc = new MockBroadcastChannel('test');
        (document as any).requestStorageAccess = jest.fn().mockResolvedValue({
            BroadcastChannel: () => fakeBc,
        });

        bootstrap();
        startHandshake();

        await jest.advanceTimersByTimeAsync(0);
        fakeBc.postMessage.mockClear();

        fakeBc.emit({
            type: 'channel-handshake-ready',
            channel: {
                here: '@trezor/connect-bootstrap-popup',
                peer: '@trezor/connect-bootstrap-iframe',
            },
        });

        expect(fakeBc.postMessage).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'channel-handshake-request',
                channel: {
                    here: '@trezor/connect-bootstrap-iframe',
                    peer: '@trezor/connect-bootstrap-popup',
                },
            }),
        );
    });

    it('stops pinging the popup once it confirms', async () => {
        const fakeBc = new MockBroadcastChannel('test');
        (document as any).requestStorageAccess = jest.fn().mockResolvedValue({
            BroadcastChannel: () => fakeBc,
        });

        const promise = bootstrap();
        startHandshake();

        await jest.advanceTimersByTimeAsync(0);

        fakeBc.emit({
            type: 'channel-handshake-confirm',
            channel: {
                here: '@trezor/connect-bootstrap-popup',
                peer: '@trezor/connect-bootstrap-iframe',
            },
        });

        await promise;
        fakeBc.postMessage.mockClear();

        await jest.advanceTimersByTimeAsync(10000);
        fakeBc.emit({
            type: 'channel-handshake-ready',
            channel: {
                here: '@trezor/connect-bootstrap-popup',
                peer: '@trezor/connect-bootstrap-iframe',
            },
        });

        expect(fakeBc.postMessage).not.toHaveBeenCalledWith(
            expect.objectContaining({ type: 'channel-handshake-request' }),
        );
    });
});

describe('bootstrap (getParams failures)', () => {
    let bootstrap: () => Promise<void>;

    it('throws when URLSearchParams is undefined', async () => {
        setLocation(POPUP_URL);

        const original = (global as any).URLSearchParams;
        delete (global as any).URLSearchParams;

        jest.isolateModules(() => {
            ({ bootstrap } = require('./bootstrap'));
        });

        bootstrap();
        startHandshake();

        await jest.advanceTimersByTimeAsync(0);

        expect(window.location.href).toBe(
            `${POPUP_URL}?connect-popup-err=${BootstrapError.ENV_NOT_SUPPORTED}`,
        );

        (global as any).URLSearchParams = original;
    });

    it('redirects with channel-id-missing error when channelId is absent', async () => {
        setLocation(POPUP_URL);

        jest.isolateModules(() => {
            ({ bootstrap } = require('./bootstrap'));
        });

        bootstrap();
        startHandshake();

        await jest.advanceTimersByTimeAsync(0);

        expect(window.location.href).toBe(
            `${POPUP_URL}?connect-popup-err=${BootstrapError.CHANNEL_ID_MISSING}`,
        );
    });
});
