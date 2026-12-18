import { act, renderHook } from '@testing-library/react';

import { CORE_CALL, CORE_CALL_CANCEL, POPUP } from '@trezor/connect';
import { WEBEXTENSION_SUITE_WEB_CHANNEL } from '@trezor/connect-common';

import { useConnectPopup } from './useConnectPopup';
import { useConnectPopupWebextension } from './useConnectPopupWebextension';

// The shared popup protocol is not under test: what the webextension link hands to it is.
jest.mock('./useConnectPopup', () => ({ useConnectPopup: jest.fn() }));

// A Chromium extension id: 32 letters from a to p.
const EXTENSION_ID = 'abcdefghijklmnopabcdefghijklmnop';
const OTHER_EXTENSION_ID = 'ponmlkjihgfedcbaponmlkjihgfedcba';

// The channel the extension stamps on every message it sends.
const extensionChannel = {
    here: WEBEXTENSION_SUITE_WEB_CHANNEL.webextension,
    peer: WEBEXTENSION_SUITE_WEB_CHANNEL.suiteWeb,
};

const handshakeRequest = () => ({ type: 'channel-handshake-request', channel: extensionChannel });
// Released callers assign UUIDs to their messages, not numbers.
const HANDSHAKE_ID = '1b4e28ba-2fa1-4f6d-8a2c-3c5a6d7e8f90';
const CALL_ID = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
const handshake = () => ({
    type: POPUP.HANDSHAKE,
    channel: extensionChannel,
    id: HANDSHAKE_ID,
    payload: { manifest: { appName: 'App' }, version: '1.0.0' },
});
const call = (payload: Record<string, unknown> = { method: 'getFeatures' }, id = CALL_ID) => ({
    type: CORE_CALL,
    channel: extensionChannel,
    id,
    payload,
});

// What the extension's service worker writes to the tab's URL.
const hashFor = (extensionId: string, message: unknown) =>
    `#extension-id=${extensionId}&message=${encodeURIComponent(JSON.stringify(message))}`;

const useConnectPopupMock = jest.mocked(useConnectPopup);

const getLastCall = () => {
    const { lastCall } = useConnectPopupMock.mock;
    if (!lastCall) throw new Error('The webextension link never called useConnectPopup.');

    return lastCall;
};
// `null` while the link is idle, then the link the shared protocol works with.
const getLink = () => getLastCall()[0];
const getForwarded = () => getLastCall()[1];

const renderWebextensionLink = (hash = '') => {
    window.history.pushState({}, '', `/${hash}`);

    return renderHook(() => useConnectPopupWebextension());
};

// What `chrome.tabs.update` does: the tab's hash changes and the page is told.
const receive = (message: unknown, extensionId = EXTENSION_ID) =>
    act(() => {
        window.history.pushState({}, '', `/${hashFor(extensionId, message)}`);
        window.dispatchEvent(new HashChangeEvent('hashchange'));
    });

describe(useConnectPopupWebextension.name, () => {
    beforeEach(() => {
        useConnectPopupMock.mockReset();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('stays idle when Suite Web was not opened by an extension', () => {
        renderWebextensionLink();

        expect(getLink()).toBeNull();
        expect(getForwarded()).toEqual([]);
    });

    describe('the id of the extension, which is also the origin of its calls', () => {
        it('is taken from the URL of the tab the extension opened', () => {
            renderWebextensionLink(`#extension-id=${EXTENSION_ID}`);

            expect(getLink()?.origin).toBe(EXTENSION_ID);
        });

        // Only a Chromium id names an extension, and its scheme keeps it apart from a website.
        it.each([
            ['the wildcard', '*'],
            ['null of a sandboxed or local page', 'null'],
            ['a space', ' '],
            ['the origin of a website', 'https://app.example'],
            ['the origin of an extension', `chrome-extension://${EXTENSION_ID}`],
            ['a name that is not an id', 'test-extension-id'],
            ['an id that is too short', EXTENSION_ID.slice(1)],
            ['an id that is too long', `${EXTENSION_ID}a`],
            ['an id in upper case', EXTENSION_ID.toUpperCase()],
            ['an id with a letter after p', `${EXTENSION_ID.slice(1)}q`],
            ['an id with something after it', `${EXTENSION_ID} `],
        ])('is not accepted as %s: the link stays idle', (_, extensionId) => {
            renderWebextensionLink(hashFor(extensionId, handshakeRequest()));

            expect(getLink()).toBeNull();
            expect(getForwarded()).toEqual([]);
        });

        it('is the first one: a later message that claims another one is dropped', () => {
            jest.spyOn(console, 'warn').mockImplementation(() => {});
            renderWebextensionLink(hashFor(EXTENSION_ID, handshakeRequest()));

            receive(call(), OTHER_EXTENSION_ID);

            expect(getLink()?.origin).toBe(EXTENSION_ID);
            expect(getForwarded()).toEqual([
                expect.objectContaining({ type: 'channel-handshake-request' }),
            ]);
        });

        it('is not taken from a message when the tab was opened without one', () => {
            renderWebextensionLink();

            receive(handshakeRequest());

            expect(getLink()).toBeNull();
            expect(getForwarded()).toEqual([]);
        });
    });

    describe('a message in the URL', () => {
        it('is passed on, and removed from the URL so it is not read again', () => {
            renderWebextensionLink(hashFor(EXTENSION_ID, handshakeRequest()));

            expect(getForwarded()).toEqual([
                expect.objectContaining({ type: 'channel-handshake-request' }),
            ]);
            expect(window.location.hash).toBe('');
        });

        // The URL decodes the hash once; a second pass would turn `%41` into `A`.
        it.each([
            '%41',
            '100% sure',
            '%',
            '50%25',
            '%E0%A4%A',
            'a+b c&d=e',
            'ünïcode ✓ 😀',
            '"q" \\ /',
        ])('arrives as the extension sent it: %p', text => {
            renderWebextensionLink(hashFor(EXTENSION_ID, handshakeRequest()));

            receive(call({ method: 'signMessage', message: text }));

            expect(getForwarded()).toContainEqual(
                expect.objectContaining({
                    type: CORE_CALL,
                    payload: { method: 'signMessage', message: text },
                }),
            );
        });

        it('is dropped when it is malformed, without failing', () => {
            expect(() =>
                renderWebextensionLink(`#extension-id=${EXTENSION_ID}&message=%7Bnot-json`),
            ).not.toThrow();

            expect(getLink()?.origin).toBe(EXTENSION_ID);
            expect(getForwarded()).toEqual([]);
        });

        it('is passed on once when the extension repeats it', () => {
            renderWebextensionLink(hashFor(EXTENSION_ID, handshakeRequest()));

            receive(call());
            receive(call());

            expect(getForwarded()).toEqual([
                expect.objectContaining({ type: 'channel-handshake-request' }),
                expect.objectContaining({ type: CORE_CALL }),
            ]);
        });

        it.each([
            ['channel-handshake-request', handshakeRequest()],
            ['POPUP.HANDSHAKE', handshake()],
            ['CORE_CALL', call()],
            ['CORE_CALL_CANCEL', { type: CORE_CALL_CANCEL, channel: extensionChannel }],
            ['POPUP.CLOSED', { type: POPUP.CLOSED, channel: extensionChannel }],
        ])('is passed on when it is a %s of the extension', (_, message) => {
            renderWebextensionLink(`#extension-id=${EXTENSION_ID}`);

            receive(message);

            expect(getForwarded()).toEqual([expect.objectContaining({ type: message.type })]);
        });

        // The caller retries its handshake only every 2 s but answers POPUP.CORE_LOADED at once,
        // and a URL update during tab load is lost, so its answer can arrive first.
        it('is passed on even before the extension has sent a handshake request', () => {
            renderWebextensionLink(`#extension-id=${EXTENSION_ID}`);

            receive(handshake());
            receive(call());

            expect(getForwarded()).toEqual([
                expect.objectContaining({ type: POPUP.HANDSHAKE }),
                expect.objectContaining({ type: CORE_CALL }),
            ]);
        });

        it.each<[string, unknown]>([
            ['no channel', undefined],
            ['a channel of another sender', { ...extensionChannel, here: '@trezor/other' }],
            ['a channel to another receiver', { ...extensionChannel, peer: '@trezor/other' }],
            [
                'the channel of Suite Web itself',
                { here: extensionChannel.peer, peer: extensionChannel.here },
            ],
            ['a channel with nothing in it', {}],
        ])('is dropped when it has %s', (_, channel) => {
            renderWebextensionLink(`#extension-id=${EXTENSION_ID}`);

            receive({ ...handshakeRequest(), channel });
            receive({ ...handshake(), channel });
            receive({ ...call(), channel });
            receive({ type: CORE_CALL_CANCEL, channel });

            expect(getForwarded()).toEqual([]);
        });

        it('is dropped when the protocol of the popup does not know its type', () => {
            renderWebextensionLink(`#extension-id=${EXTENSION_ID}`);

            receive({ type: 'something-else', channel: extensionChannel });
            receive({ channel: extensionChannel });

            expect(getForwarded()).toEqual([]);
        });

        it.each<[string, unknown]>([
            ['a number', 5],
            ['a string', 'text'],
            ['a list', [call()]],
            ['a boolean', true],
        ])('is dropped when it is %s and not a message', (_, value) => {
            renderWebextensionLink(`#extension-id=${EXTENSION_ID}`);

            receive(value);

            expect(getForwarded()).toEqual([]);
        });
    });
});
