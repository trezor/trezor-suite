import { type PropsWithChildren } from 'react';

import { act, renderHook } from '@testing-library/react';

import { connectPopupActions } from '@suite-common/connect-popup';
import { CORE_CALL, CORE_CALL_CANCEL, POPUP } from '@trezor/connect';
import { ServicesProvider } from '@trezor/dependency-injection';
import { type DispatchDep } from '@trezor/redux-utils';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { useConnectPopup } from './useConnectPopup';
import { useConnectPopupWeb } from './useConnectPopupWeb';

// The shared popup protocol is not under test: what the web link hands to it is.
jest.mock('./useConnectPopup', () => ({ useConnectPopup: jest.fn() }));

// Delivers a message to every other open channel of the same name, as a browser does.
class MockBroadcastChannel {
    static channels: MockBroadcastChannel[] = [];

    private listeners = new Set<(event: MessageEvent) => void>();
    private isClosed = false;

    constructor(readonly name: string) {
        MockBroadcastChannel.channels.push(this);
    }

    postMessage(data: unknown) {
        MockBroadcastChannel.channels
            .filter(channel => channel !== this && channel.name === this.name && !channel.isClosed)
            .forEach(channel =>
                channel.listeners.forEach(listener =>
                    listener(new MessageEvent('message', { data })),
                ),
            );
    }

    addEventListener(_type: string, listener: (event: MessageEvent) => void) {
        this.listeners.add(listener);
    }

    removeEventListener(_type: string, listener: (event: MessageEvent) => void) {
        this.listeners.delete(listener);
    }

    close() {
        this.isClosed = true;
    }
}

const REQUEST_ID = 'request-1';
const CALLER_ORIGIN = 'https://app.example';
const OTHER_ORIGIN = 'https://other.example';
const HANDSHAKE_TIMEOUT = 3000;
const HANDSHAKE_TIMEOUT_ACTION = connectPopupActions.setError({
    code: 'Handshake_Error',
    message: 'handshake-timeout',
});

// What the bootstrap iframe forwards from connect-web, stamped with the origin it verified.
const callerChannel = { here: '@trezor/connect-web', peer: '@trezor/connect-popup' };

const handshakeRequest = (origin: unknown, pageId?: unknown) => ({
    type: 'channel-handshake-request',
    channel: callerChannel,
    origin,
    pageId,
});
const handshake = (origin: unknown, pageId?: unknown) => ({
    type: POPUP.HANDSHAKE,
    channel: callerChannel,
    origin,
    pageId,
    id: 1,
    payload: { manifest: { appName: 'App' }, version: '1.0.0' },
});
const call = (origin: unknown, pageId?: unknown) => ({
    type: CORE_CALL,
    channel: callerChannel,
    origin,
    pageId,
    id: 2,
    payload: { method: 'getFeatures' },
});

const useConnectPopupMock = jest.mocked(useConnectPopup);

const getLastCall = () => {
    const { lastCall } = useConnectPopupMock.mock;
    if (!lastCall) throw new Error('The web link never called useConnectPopup.');

    return lastCall;
};
// `null` until the channel to the caller exists, then the link the shared protocol works with.
const getLinkOrigin = () => getLastCall()[0]?.origin;
const getForwardedTypes = () => getLastCall()[1].map(message => message.type);

const renderWebLink = (url = `/?connect-popup-req=${REQUEST_ID}`) => {
    window.history.pushState({}, '', url);

    const { actions, dispatch } = createMockDispatch({ getState: () => ({}) });
    const services: { store: DispatchDep } = { store: { dispatch } };
    const view = renderHook(() => useConnectPopupWeb(), {
        wrapper: ({ children }: PropsWithChildren) => (
            <ServicesProvider services={services}>{children}</ServicesProvider>
        ),
    });

    // The other end of the channel: where the caller's messages come from.
    const bootstrap = new MockBroadcastChannel(`@trezor/connect-popup/${REQUEST_ID}`);
    const sent: unknown[] = [];
    bootstrap.addEventListener('message', event => sent.push(event.data));
    const receive = (message: unknown) => act(() => bootstrap.postMessage(message));

    return { ...view, actions, bootstrap, receive, sent };
};

describe(useConnectPopupWeb.name, () => {
    beforeAll(() => {
        Object.defineProperty(window, 'BroadcastChannel', {
            value: MockBroadcastChannel,
            configurable: true,
            writable: true,
        });
    });

    beforeEach(() => {
        jest.useFakeTimers();
        useConnectPopupMock.mockReset();
        MockBroadcastChannel.channels = [];
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    describe('the origin of the caller', () => {
        it('is not known until the caller has been identified', () => {
            renderWebLink();

            expect(getLinkOrigin()).toBe('*');
        });

        it('is the origin the bootstrap verified for it, and the handshake is passed on', () => {
            const { receive } = renderWebLink();

            receive(handshakeRequest(CALLER_ORIGIN));

            expect(getLinkOrigin()).toBe(CALLER_ORIGIN);
            expect(getForwardedTypes()).toEqual(['channel-handshake-request']);
        });

        it('stays the first one, however often the same caller repeats its handshake', () => {
            const { receive } = renderWebLink();

            receive(handshakeRequest(CALLER_ORIGIN));
            receive(handshakeRequest(CALLER_ORIGIN));

            expect(getLinkOrigin()).toBe(CALLER_ORIGIN);
            expect(getForwardedTypes()).toEqual([
                'channel-handshake-request',
                'channel-handshake-request',
            ]);
        });

        it('stays the first one when a handshake claims another origin later', () => {
            const { receive, actions } = renderWebLink();
            receive(handshakeRequest(CALLER_ORIGIN));

            receive(handshakeRequest(OTHER_ORIGIN));

            expect(getLinkOrigin()).toBe(CALLER_ORIGIN);
            expect(getForwardedTypes()).toEqual(['channel-handshake-request']);
            expect(actions).toEqual([]);
        });
    });

    describe('the page of the caller', () => {
        const CALLER_PAGE = 'page-a';
        const OTHER_PAGE = 'page-b';

        it('is the first page id the bootstrap stamped, and another page is dropped', () => {
            const { receive } = renderWebLink();

            receive(handshakeRequest(CALLER_ORIGIN, CALLER_PAGE));
            receive(handshake(CALLER_ORIGIN, OTHER_PAGE));
            receive(call(CALLER_ORIGIN, OTHER_PAGE));

            expect(getForwardedTypes()).toEqual(['channel-handshake-request']);
        });

        it('keeps passing on a message without a page id, as an older bootstrap sends it', () => {
            const { receive } = renderWebLink();

            receive(handshakeRequest(CALLER_ORIGIN));
            receive(call(CALLER_ORIGIN));

            expect(getForwardedTypes()).toEqual(['channel-handshake-request', CORE_CALL]);
        });

        // The bootstrap of the named page stamps every message, so one without an id comes from
        // another iframe on the channel.
        it('drops a message without a page id once the page has been named', () => {
            const { receive } = renderWebLink();
            receive(handshakeRequest(CALLER_ORIGIN, CALLER_PAGE));

            receive(call(CALLER_ORIGIN));
            receive({ type: POPUP.CLOSED, channel: callerChannel });
            receive({ type: CORE_CALL_CANCEL, channel: callerChannel });

            expect(getForwardedTypes()).toEqual(['channel-handshake-request']);
        });

        it('is stamped on the replies to the caller', () => {
            const { receive, sent } = renderWebLink();
            receive(handshakeRequest(CALLER_ORIGIN, CALLER_PAGE));

            const link = getLastCall()[0];
            if (!link) throw new Error('The web link never called useConnectPopup.');

            act(() => link.sendMessage({ type: 'channel-handshake-confirm' }));

            expect(sent).toContainEqual(
                expect.objectContaining({
                    type: 'channel-handshake-confirm',
                    pageId: CALLER_PAGE,
                }),
            );
        });

        it('is stamped on the POPUP.CLOSED sent when the popup unloads', () => {
            const { receive, sent } = renderWebLink();
            receive(handshakeRequest(CALLER_ORIGIN, CALLER_PAGE));

            act(() => {
                window.dispatchEvent(new Event('beforeunload'));
            });

            expect(sent).toContainEqual({
                type: POPUP.CLOSED,
                channel: { here: '@trezor/connect-popup', peer: '@trezor/connect-web' },
                pageId: CALLER_PAGE,
            });
        });

        it.each([CORE_CALL_CANCEL, POPUP.CLOSED])('drops %s from another page', type => {
            const { receive } = renderWebLink();
            receive(handshakeRequest(CALLER_ORIGIN, CALLER_PAGE));

            receive({ type, channel: callerChannel, pageId: OTHER_PAGE });

            expect(getForwardedTypes()).toEqual(['channel-handshake-request']);
        });

        it('does not take the origin from a message of another page', () => {
            const { receive } = renderWebLink();
            receive(handshakeRequest('null', CALLER_PAGE));

            receive(handshakeRequest(OTHER_ORIGIN, OTHER_PAGE));

            expect(getForwardedTypes()).toEqual(['channel-handshake-request']);
            expect(getLinkOrigin()).toBe('*');
        });

        it('passes on every message the named page sends', () => {
            const { receive } = renderWebLink();
            receive(handshakeRequest(CALLER_ORIGIN, CALLER_PAGE));

            receive(handshake(CALLER_ORIGIN, CALLER_PAGE));
            receive(call(CALLER_ORIGIN, CALLER_PAGE));
            receive({ type: CORE_CALL_CANCEL, channel: callerChannel, pageId: CALLER_PAGE });
            receive({ type: POPUP.CLOSED, channel: callerChannel, pageId: CALLER_PAGE });

            expect(getForwardedTypes()).toEqual([
                'channel-handshake-request',
                POPUP.HANDSHAKE,
                CORE_CALL,
                CORE_CALL_CANCEL,
                POPUP.CLOSED,
            ]);
        });
    });

    describe('a handshake without an established origin', () => {
        it.each<[string, unknown]>([
            ['the wildcard', '*'],
            ['an empty string', ''],
            ['null of a sandboxed or local page', 'null'],
            ['a padded origin', ` ${CALLER_ORIGIN}`],
            ['a wildcard inside an origin', 'https://*.example.com'],
            ['a scheme with no host', 'myapp://'],
            ['an undefined origin', undefined],
            ['an origin that is not a string', 42],
        ])(
            'does not identify the caller by %s, but is still passed on to be confirmed',
            (_, origin) => {
                const { receive } = renderWebLink();

                receive(handshakeRequest(origin));

                expect(getLinkOrigin()).toBe('*');
                expect(getForwardedTypes()).toEqual(['channel-handshake-request']);
            },
        );

        it('does not identify the caller by a handshake without the origin at all', () => {
            const { receive } = renderWebLink();

            receive({ type: 'channel-handshake-request', channel: callerChannel });

            expect(getLinkOrigin()).toBe('*');
            expect(getForwardedTypes()).toEqual(['channel-handshake-request']);
        });

        it('can still be followed by the handshake of the caller', () => {
            const { receive } = renderWebLink();
            receive(handshakeRequest('*'));

            receive(handshakeRequest(CALLER_ORIGIN));

            expect(getLinkOrigin()).toBe(CALLER_ORIGIN);
            expect(getForwardedTypes()).toEqual([
                'channel-handshake-request',
                'channel-handshake-request',
            ]);
        });

        // An unnamed message must not replace the caller that has been identified.
        it('is dropped once the caller has been identified', () => {
            const { receive, actions } = renderWebLink();
            receive(handshakeRequest(CALLER_ORIGIN));

            receive(handshakeRequest('*'));

            expect(getLinkOrigin()).toBe(CALLER_ORIGIN);
            expect(getForwardedTypes()).toEqual(['channel-handshake-request']);
            expect(actions).toEqual([]);
        });
    });

    describe('a message that starts a call', () => {
        const startsCall = [
            ['the POPUP.HANDSHAKE', handshake],
            ['the CORE_CALL', call],
        ] as const;

        // connect-web answers POPUP.CORE_LOADED at once but retries its handshake request only
        // every 2 s, so the answer can identify the link first.
        it.each(startsCall)(
            'identifies the caller when the bootstrap stamped it with an origin, before any handshake request: %s',
            (_, createMessage) => {
                const { receive } = renderWebLink();

                receive(createMessage(CALLER_ORIGIN));

                expect(getLinkOrigin()).toBe(CALLER_ORIGIN);
                expect(getForwardedTypes()).toEqual([createMessage(CALLER_ORIGIN).type]);
            },
        );

        it('is passed on when the POPUP.HANDSHAKE arrives before the caller’s handshake request', () => {
            const { receive, actions } = renderWebLink();

            // What a live popup receives: the answer first, the handshake request on its retry.
            receive(handshake(CALLER_ORIGIN));
            receive(handshakeRequest(CALLER_ORIGIN));

            expect(getForwardedTypes()).toEqual([POPUP.HANDSHAKE, 'channel-handshake-request']);
            expect(actions).toEqual([]);
        });

        it.each(startsCall)('is passed on with an unnamed origin: %s', (_, createMessage) => {
            const { receive, actions } = renderWebLink();

            receive(createMessage('*'));

            expect(getLinkOrigin()).toBe('*');
            expect(getForwardedTypes()).toEqual([createMessage('*').type]);
            expect(actions).toEqual([]);
        });

        it('is still identified by a later handshake after an unnamed call', () => {
            const { receive } = renderWebLink();

            receive(call('*'));
            receive(handshakeRequest(CALLER_ORIGIN));

            expect(getLinkOrigin()).toBe(CALLER_ORIGIN);
            expect(getForwardedTypes()).toEqual([CORE_CALL, 'channel-handshake-request']);
        });

        it('is passed on from the caller that has been identified', () => {
            const { receive } = renderWebLink();

            receive(handshakeRequest(CALLER_ORIGIN));
            receive(handshake(CALLER_ORIGIN));
            receive(call(CALLER_ORIGIN));

            expect(getForwardedTypes()).toEqual([
                'channel-handshake-request',
                POPUP.HANDSHAKE,
                CORE_CALL,
            ]);
        });

        it.each(startsCall)(
            'is not passed on when it was not verified to come from the identified caller: %s',
            (_, createMessage) => {
                const { receive } = renderWebLink();
                receive(handshakeRequest(CALLER_ORIGIN));

                receive(createMessage(OTHER_ORIGIN));
                receive(createMessage('*'));
                receive(createMessage(undefined));

                expect(getForwardedTypes()).toEqual(['channel-handshake-request']);
            },
        );

        it.each(startsCall)(
            'is passed on after a handshake without an established origin: %s',
            (_, createMessage) => {
                const { receive } = renderWebLink();
                receive(handshakeRequest('*'));

                receive(createMessage('*'));

                expect(getForwardedTypes()).toEqual([
                    'channel-handshake-request',
                    createMessage('*').type,
                ]);
            },
        );
    });

    // Withdrawing a call grants nothing, so it does not wait for the caller to be identified.
    it.each([
        ['CORE_CALL_CANCEL', { type: CORE_CALL_CANCEL, channel: callerChannel }],
        ['POPUP.CLOSED', { type: POPUP.CLOSED, channel: callerChannel }],
    ])('passes on %s before the caller has been identified', (_, message) => {
        const { receive } = renderWebLink();

        receive(message);

        expect(getForwardedTypes()).toEqual([message.type]);
    });

    describe('a message that connect-web did not send to the popup', () => {
        it.each<[string, unknown]>([
            ['no channel', undefined],
            [
                'a channel of another sender',
                { here: '@trezor/connect-core', peer: callerChannel.peer },
            ],
            ['a channel to another receiver', { here: callerChannel.here, peer: '@trezor/other' }],
            [
                'the channel of the popup itself',
                { here: callerChannel.peer, peer: callerChannel.here },
            ],
            ['a channel with nothing in it', {}],
        ])('is ignored when it has %s', (_, channel) => {
            const { receive, actions } = renderWebLink();

            expect(() => {
                receive({ ...handshakeRequest(CALLER_ORIGIN), channel });
                receive({ ...handshake(CALLER_ORIGIN), channel });
                receive({ ...call(CALLER_ORIGIN), channel });
                receive({ type: CORE_CALL_CANCEL, channel });
            }).not.toThrow();

            expect(getLinkOrigin()).toBe('*');
            expect(getForwardedTypes()).toEqual([]);
            expect(actions).toEqual([]);
        });

        it('is ignored when it has no type', () => {
            const { receive } = renderWebLink();

            receive({ channel: callerChannel, origin: CALLER_ORIGIN });

            expect(getLinkOrigin()).toBe('*');
            expect(getForwardedTypes()).toEqual([]);
        });
    });

    it('closes itself for a handshake of another popup, which takes over the call', () => {
        const close = jest.spyOn(window, 'close').mockImplementation(() => {});
        const { receive } = renderWebLink();

        receive({
            type: 'channel-handshake-request',
            channel: {
                here: '@trezor/connect-bootstrap-iframe',
                peer: '@trezor/connect-bootstrap-popup',
            },
        });

        expect(close).toHaveBeenCalledTimes(1);
        expect(getForwardedTypes()).toEqual([]);
    });

    it('closes itself for another popup of its own origin only', () => {
        const close = jest.spyOn(window, 'close').mockImplementation(() => {});
        const { receive } = renderWebLink();

        receive(handshakeRequest(CALLER_ORIGIN, 'page-a'));

        // Another page on the same channel cannot close the popup of the page that owns it, with
        // an older bootstrap that stamps no origin or from another origin.
        receive({
            type: 'channel-handshake-request',
            channel: {
                here: '@trezor/connect-bootstrap-iframe',
                peer: '@trezor/connect-bootstrap-popup',
            },
            pageId: 'page-b',
        });
        receive({
            type: 'channel-handshake-request',
            channel: {
                here: '@trezor/connect-bootstrap-iframe',
                peer: '@trezor/connect-bootstrap-popup',
            },
            origin: OTHER_ORIGIN,
            pageId: 'page-b',
        });
        expect(close).not.toHaveBeenCalled();

        // A new popup of the page that owns the channel still takes the call over.
        receive({
            type: 'channel-handshake-request',
            channel: {
                here: '@trezor/connect-bootstrap-iframe',
                peer: '@trezor/connect-bootstrap-popup',
            },
            origin: CALLER_ORIGIN,
            pageId: 'page-a',
        });
        expect(close).toHaveBeenCalledTimes(1);

        // So does one of the page after it rebuilt its bootstrap iframe, with a new page id.
        receive({
            type: 'channel-handshake-request',
            channel: {
                here: '@trezor/connect-bootstrap-iframe',
                peer: '@trezor/connect-bootstrap-popup',
            },
            origin: CALLER_ORIGIN,
            pageId: 'page-c',
        });
        expect(close).toHaveBeenCalledTimes(2);
    });

    it('closes itself for another popup of its own page before the origin is established', () => {
        const close = jest.spyOn(window, 'close').mockImplementation(() => {});
        const { receive } = renderWebLink();
        const popupRequest = {
            type: 'channel-handshake-request',
            channel: {
                here: '@trezor/connect-bootstrap-iframe',
                peer: '@trezor/connect-bootstrap-popup',
            },
        };
        receive(handshakeRequest('null', 'page-a'));

        receive({ ...popupRequest, pageId: 'page-b' });
        expect(close).not.toHaveBeenCalled();

        receive({ ...popupRequest, pageId: 'page-a' });
        expect(close).toHaveBeenCalledTimes(1);
    });

    describe('the handshake timeout', () => {
        it('reports a handshake that did not come in time', () => {
            const { actions } = renderWebLink();

            act(() => {
                jest.advanceTimersByTime(HANDSHAKE_TIMEOUT);
            });

            expect(actions).toEqual([HANDSHAKE_TIMEOUT_ACTION]);
            expect(getLastCall()[0]).toBeNull();
        });

        it('does not report a caller that was identified in time', () => {
            const { receive, actions } = renderWebLink();
            receive(handshakeRequest(CALLER_ORIGIN));

            act(() => {
                jest.advanceTimersByTime(HANDSHAKE_TIMEOUT * 2);
            });

            expect(actions).toEqual([]);
        });

        it('reports a caller whose answer identified it but never sent its handshake request', () => {
            const { receive, actions } = renderWebLink();
            receive(handshake(CALLER_ORIGIN));

            act(() => {
                jest.advanceTimersByTime(HANDSHAKE_TIMEOUT * 2);
            });

            expect(actions).toEqual([HANDSHAKE_TIMEOUT_ACTION]);
        });

        it('does not report a caller whose answer was followed by its handshake request', () => {
            const { receive, actions } = renderWebLink();
            receive(handshake(CALLER_ORIGIN));
            receive(handshakeRequest(CALLER_ORIGIN));

            act(() => {
                jest.advanceTimersByTime(HANDSHAKE_TIMEOUT * 2);
            });

            expect(actions).toEqual([]);
        });

        it('gives the caller a full timeout from its answer', () => {
            const { receive, actions } = renderWebLink();

            act(() => {
                jest.advanceTimersByTime(HANDSHAKE_TIMEOUT - 1000);
            });
            receive(handshake(CALLER_ORIGIN));

            act(() => {
                jest.advanceTimersByTime(HANDSHAKE_TIMEOUT - 1000);
            });
            expect(actions).toEqual([]);

            act(() => {
                jest.advanceTimersByTime(2000);
            });
            expect(actions).toEqual([HANDSHAKE_TIMEOUT_ACTION]);
        });
    });

    it('stays idle when the popup was opened without the request id of a caller', () => {
        const { actions, bootstrap } = renderWebLink('/');

        expect(getLinkOrigin()).toBeUndefined();
        expect(getLastCall()[0]).toBeNull();
        // No channel was opened: the only one is the caller's end of it, which the test made.
        expect(MockBroadcastChannel.channels).toEqual([bootstrap]);
        expect(actions).toEqual([]);
    });
});
