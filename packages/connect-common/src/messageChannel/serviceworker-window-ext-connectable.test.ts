/**
 * @jest-environment jsdom
 */
import { ServiceWorkerWindowExtConnectableChannel } from './serviceworker-window-ext-connectable';

type TestMessage = { type: 'test-message'; channel?: { peer: string; here: string } };

const ALLOWED_ORIGIN = 'https://connect.trezor.io';
const POPUP_TAB_ID = 42;

type MessageListener = (
    message: any,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response?: any) => void,
) => void | boolean;

const installChromeMock = (tabUrl?: string) => {
    const listeners = new Set<MessageListener>();
    const updateTab = jest.fn();
    (globalThis as any).chrome = {
        runtime: {
            id: 'test-extension-id',
            onMessageExternal: {
                addListener: (cb: MessageListener) => listeners.add(cb),
                removeListener: (cb: MessageListener) => listeners.delete(cb),
            },
        },
        tabs: {
            update: updateTab,
            get: jest.fn((_tabId: number, callback: (tab: Partial<chrome.tabs.Tab>) => void) =>
                callback({ url: tabUrl }),
            ),
        },
    };

    return {
        updateTab,
        invoke: (sender: chrome.runtime.MessageSender, message: any) => {
            const sendResponse = jest.fn();
            listeners.forEach(l => l(message, sender, sendResponse));

            return sendResponse;
        },
    };
};

// Mirrors the channel direction expected by AbstractMessageChannel.onMessage:
// incoming.channel.peer === channel.here && incoming.channel.here === channel.peer.
const validMessage = {
    type: 'test-message',
    channel: { peer: '@trezor/connect-webextension', here: '@trezor/connect-popup' },
};

const senderWithUrl = (url: string): chrome.runtime.MessageSender =>
    ({ tab: { url } }) as chrome.runtime.MessageSender;

const senderWithUrlAndTab = (url: string, id: number): chrome.runtime.MessageSender =>
    ({ tab: { url, id } }) as chrome.runtime.MessageSender;

// The sender tab check awaits the popup tab id, so delivery takes several microtasks. A zero
// timeout runs after all of them.
const flushPromises = () => new Promise(resolve => setTimeout(resolve, 0));

describe('ServiceWorkerWindowExtConnectableChannel allowedOrigin guard', () => {
    let chromeMock: ReturnType<typeof installChromeMock>;
    let channel: ServiceWorkerWindowExtConnectableChannel<TestMessage>;
    let onMessageSpy: jest.SpyInstance;

    beforeEach(() => {
        chromeMock = installChromeMock();
        channel = new ServiceWorkerWindowExtConnectableChannel<TestMessage>({
            channel: {
                here: '@trezor/connect-webextension',
                peer: '@trezor/connect-popup',
            },
            currentId: () => Promise.resolve(POPUP_TAB_ID),
            allowedOrigin: ALLOWED_ORIGIN,
        });
        // `onMessage` is protected; spy on the instance to observe acceptance.
        onMessageSpy = jest.spyOn(channel as any, 'onMessage').mockImplementation(() => undefined);
        channel.connect();
    });

    afterEach(() => {
        channel.disconnect();
        onMessageSpy.mockRestore();
        delete (globalThis as any).chrome;
    });

    it('forwards messages whose sender.tab.url has the exact allowed origin', async () => {
        chromeMock.invoke(
            senderWithUrlAndTab(`${ALLOWED_ORIGIN}/popup.html?x=1`, POPUP_TAB_ID),
            validMessage,
        );
        await flushPromises();

        expect(onMessageSpy).toHaveBeenCalledTimes(1);
    });

    it('drops the look-alike "https://connect.trezor.io.attacker.com/..." prefix bypass', async () => {
        chromeMock.invoke(
            senderWithUrlAndTab('https://connect.trezor.io.attacker.com/popup.html', POPUP_TAB_ID),
            validMessage,
        );
        await flushPromises();

        expect(onMessageSpy).not.toHaveBeenCalled();
    });

    it('drops senders on a different scheme (http vs https)', async () => {
        chromeMock.invoke(
            senderWithUrlAndTab('http://connect.trezor.io/popup.html', POPUP_TAB_ID),
            validMessage,
        );
        await flushPromises();

        expect(onMessageSpy).not.toHaveBeenCalled();
    });

    it('drops senders with a malformed sender.tab.url', async () => {
        chromeMock.invoke(senderWithUrlAndTab('not a url', POPUP_TAB_ID), validMessage);
        await flushPromises();

        expect(onMessageSpy).not.toHaveBeenCalled();
    });

    it('drops senders whose tab has no URL (e.g. missing host_permissions)', async () => {
        chromeMock.invoke(
            { tab: { id: POPUP_TAB_ID } } as chrome.runtime.MessageSender,
            validMessage,
        );
        await flushPromises();

        expect(onMessageSpy).not.toHaveBeenCalled();
    });

    it('drops messages when allowedOrigin itself is malformed', async () => {
        channel.disconnect();
        const badChannel = new ServiceWorkerWindowExtConnectableChannel<TestMessage>({
            channel: {
                here: '@trezor/connect-webextension',
                peer: '@trezor/connect-popup',
            },
            currentId: () => Promise.resolve(POPUP_TAB_ID),
            allowedOrigin: 'not a url',
        });
        const badOnMessage = jest
            .spyOn(badChannel as any, 'onMessage')
            .mockImplementation(() => undefined);
        badChannel.connect();

        chromeMock.invoke(
            senderWithUrlAndTab(`${ALLOWED_ORIGIN}/popup.html`, POPUP_TAB_ID),
            validMessage,
        );
        await flushPromises();

        expect(badOnMessage).not.toHaveBeenCalled();
        badChannel.disconnect();
    });

    it('drops messages whose sender has no tab', async () => {
        chromeMock.invoke({} as chrome.runtime.MessageSender, validMessage);
        await flushPromises();

        expect(onMessageSpy).not.toHaveBeenCalled();
    });
});

describe('ServiceWorkerWindowExtConnectableChannel popup tab binding', () => {
    let chromeMock: ReturnType<typeof installChromeMock>;
    let channel: ServiceWorkerWindowExtConnectableChannel<TestMessage> | undefined;
    let onMessageSpy: jest.SpyInstance;

    const connectWith = (currentId: () => Promise<number | undefined> | undefined) => {
        channel = new ServiceWorkerWindowExtConnectableChannel<TestMessage>({
            channel: {
                here: '@trezor/connect-webextension',
                peer: '@trezor/connect-popup',
            },
            currentId,
            allowedOrigin: ALLOWED_ORIGIN,
        });
        onMessageSpy = jest.spyOn(channel as any, 'onMessage').mockImplementation(() => undefined);
        channel.connect();
    };

    beforeEach(() => {
        chromeMock = installChromeMock();
    });

    afterEach(() => {
        channel?.disconnect();
        onMessageSpy?.mockRestore();
        delete (globalThis as any).chrome;
    });

    it('accepts a reply from the tab the channel opened', async () => {
        connectWith(() => Promise.resolve(POPUP_TAB_ID));

        chromeMock.invoke(
            senderWithUrlAndTab(`${ALLOWED_ORIGIN}/popup.html`, POPUP_TAB_ID),
            validMessage,
        );
        await flushPromises();

        expect(onMessageSpy).toHaveBeenCalledTimes(1);
    });

    it('drops a reply from another tab on the popup origin', async () => {
        connectWith(() => Promise.resolve(POPUP_TAB_ID));

        chromeMock.invoke(
            senderWithUrlAndTab(`${ALLOWED_ORIGIN}/popup.html`, POPUP_TAB_ID + 1),
            validMessage,
        );
        await flushPromises();

        expect(onMessageSpy).not.toHaveBeenCalled();
    });

    it('drops a reply whose sender has no tab id', async () => {
        connectWith(() => Promise.resolve(POPUP_TAB_ID));

        chromeMock.invoke(senderWithUrl(`${ALLOWED_ORIGIN}/popup.html`), validMessage);
        await flushPromises();

        expect(onMessageSpy).not.toHaveBeenCalled();
    });

    it('drops a reply while the popup tab id is not known yet', async () => {
        connectWith(() => Promise.resolve(undefined));

        chromeMock.invoke(
            senderWithUrlAndTab(`${ALLOWED_ORIGIN}/popup.html`, POPUP_TAB_ID),
            validMessage,
        );
        await flushPromises();

        expect(onMessageSpy).not.toHaveBeenCalled();
    });

    it('drops a reply when the popup tab id cannot be resolved', async () => {
        connectWith(() => Promise.reject(new Error('popup was never opened')));

        chromeMock.invoke(
            senderWithUrlAndTab(`${ALLOWED_ORIGIN}/popup.html`, POPUP_TAB_ID),
            validMessage,
        );
        await flushPromises();

        expect(onMessageSpy).not.toHaveBeenCalled();
    });

    it('keeps the order of replies that arrive before the popup tab id resolves', async () => {
        let resolvePopupTab!: (id: number) => void;
        const popupTab = new Promise<number>(resolve => {
            resolvePopupTab = resolve;
        });
        connectWith(() => popupTab);

        chromeMock.invoke(senderWithUrlAndTab(`${ALLOWED_ORIGIN}/popup.html`, POPUP_TAB_ID), {
            ...validMessage,
            sequence: 1,
        });
        chromeMock.invoke(senderWithUrlAndTab(`${ALLOWED_ORIGIN}/popup.html`, POPUP_TAB_ID), {
            ...validMessage,
            sequence: 2,
        });
        resolvePopupTab(POPUP_TAB_ID);
        await flushPromises();

        expect(onMessageSpy.mock.calls.map(([message]) => message.sequence)).toEqual([1, 2]);
    });
});

describe('ServiceWorkerWindowExtConnectableChannel tab update', () => {
    beforeEach(() => jest.useFakeTimers());

    afterEach(() => {
        jest.useRealTimers();
        delete (globalThis as any).chrome;
    });

    const sendWhileTabIsAt = async (tabUrl: string) => {
        const { updateTab } = installChromeMock(tabUrl);
        const channel = new ServiceWorkerWindowExtConnectableChannel<TestMessage>({
            channel: {
                here: '@trezor/connect-webextension',
                peer: '@trezor/connect-popup',
            },
            currentId: () => Promise.resolve(1),
            allowedOrigin: ALLOWED_ORIGIN,
        });
        channel.postMessage({ type: 'test-message' }, { usePromise: false });
        await jest.runAllTimersAsync();

        return updateTab;
    };

    it('writes the message into the hash of the Suite tab', async () => {
        const updateTab = await sendWhileTabIsAt(`${ALLOWED_ORIGIN}/popup.html`);

        expect(updateTab).toHaveBeenCalledWith(1, {
            url: expect.stringMatching(
                /^https:\/\/connect\.trezor\.io\/popup\.html#extension-id=test-extension-id&message=/,
            ),
        });
    });

    it.each(['about:blank', 'https://example.com/'])(
        'does not navigate a tab that is at %s',
        async tabUrl => {
            const updateTab = await sendWhileTabIsAt(tabUrl);

            expect(updateTab).not.toHaveBeenCalled();
        },
    );
});
