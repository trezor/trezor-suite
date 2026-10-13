// Store IPC handlers registered by the module
const ipcHandlers: Record<string, (...args: any[]) => any> = {};

jest.mock('../ipcMain', () => ({
    ipcMain: {
        handle: (channel: string, handler: (...args: any[]) => any) => {
            ipcHandlers[channel] = handler;
        },
    },
}));

// A utility process cannot be forked in a test, so the proxies the bridges run behind are faked and
// their lifecycle observed through them.
const createFakeProxy = () => {
    const fakeProxy = {
        running: false,
        run: jest.fn(() => {
            fakeProxy.running = true;

            return Promise.resolve(true);
        }),
        watch: jest.fn(),
        request: jest.fn(() => Promise.resolve()),
        dispose: jest.fn(() => {
            fakeProxy.running = false;
        }),
    };

    return fakeProxy;
};

const proxy = createFakeProxy();
const hidProxy = createFakeProxy();

jest.mock('../libs/thread-proxy', () => ({
    // Only the bundled bridge is kept alive, the HID one runs on request.
    ThreadProxy: jest.fn(({ keepAlive }) => (keepAlive ? proxy : hidProxy)),
}));

import { TypedEmitter, createDeferred } from '@trezor/utils';

import { init, initBackground } from './bridge';
import type { MessageSystemGate } from './message-system';
import type { Dependencies } from './module';

const logger = {
    info: jest.fn(),
    debug: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
};

// Lets the promise chains of the module settle; `setImmediate` is left unfaked for it, so that
// only the watcher interval is under the control of the fake timers.
const flushPromises = () => new Promise(resolve => setImmediate(resolve));

const initBridge = (isKillswitchActive: boolean) =>
    init({
        store: {} as Dependencies['store'],
        mainWindowProxy: {
            getInstance: () => undefined,
        } as unknown as Dependencies['mainWindowProxy'],
        mainThreadEmitter: { emit: jest.fn() } as unknown as Dependencies['mainThreadEmitter'],
        messageSystem: {
            getGate: () => ({ isKillswitchActive, killswitchMessageId: undefined }),
        } as unknown as Dependencies['messageSystem'],
        logger: logger as unknown as Dependencies['logger'],
    } as Dependencies);

// The gate is read by the module itself, so the fake is mutable and its subscribers are fired by
// the test, the way a later poll would.
const initBackgroundBridge = (isKillswitchActive: boolean) => {
    let gate: MessageSystemGate = { isKillswitchActive, killswitchMessageId: undefined };
    const listeners: ((gate: MessageSystemGate) => void)[] = [];
    const mainThreadEmitter: Dependencies['mainThreadEmitter'] = new TypedEmitter();

    const module = initBackground({
        store: {
            getBridgeSettings: () => ({}),
        } as unknown as Dependencies['store'],
        mainWindowProxy: {
            getInstance: () => undefined,
        } as unknown as Dependencies['mainWindowProxy'],
        mainThreadEmitter,
        messageSystem: {
            getGate: () => gate,
            subscribe: (listener: (gate: MessageSystemGate) => void) => {
                listeners.push(listener);

                return () => {};
            },
        } as unknown as Dependencies['messageSystem'],
        logger: logger as unknown as Dependencies['logger'],
    });

    return {
        ...module,
        requestHidBridge: async () => {
            mainThreadEmitter.emit('module/bridge/start-hid');
            await flushPromises();
        },
        publishGate: async (nextIsKillswitchActive: boolean) => {
            gate = { isKillswitchActive: nextIsKillswitchActive, killswitchMessageId: undefined };
            listeners.forEach(listener => listener(gate));
            await flushPromises();
        },
    };
};

describe('bridge module', () => {
    it('does not toggle the bridge while the message system disabled it', async () => {
        initBridge(true);
        const toggle = ipcHandlers['bridge/toggle'];

        await expect(toggle?.()).resolves.toStrictEqual({
            success: false,
            error: 'DISABLED_BY_MESSAGE_SYSTEM',
        });
    });

    describe('background', () => {
        beforeEach(() => {
            jest.clearAllMocks();
            proxy.running = false;
            hidProxy.running = false;
            jest.useFakeTimers({ doNotFake: ['setImmediate'] });
            // No external bridge: `status()` asks the one on 21328 over `fetch`.
            global.fetch = jest.fn(() => Promise.reject(new Error('Connection refused')));
        });

        afterEach(() => {
            jest.clearAllTimers();
            jest.useRealTimers();
        });

        it('starts neither the bridge nor its watcher while the message system disabled it, and starts both when a config drops the killswitch', async () => {
            const module = initBackgroundBridge(true);

            await module.onLoad();
            await flushPromises();

            expect(proxy.run).not.toHaveBeenCalled();
            expect(jest.getTimerCount()).toBe(0);

            await module.publishGate(false);

            expect(proxy.run).toHaveBeenCalledTimes(1);
            // The 30 s watcher, which only runs while the bridge may run at all.
            expect(jest.getTimerCount()).toBe(1);
        });

        it('stops the bridge and its watcher when the message system disables the app', async () => {
            const module = initBackgroundBridge(false);

            await module.onLoad();
            await flushPromises();
            expect(proxy.run).toHaveBeenCalledTimes(1);
            expect(jest.getTimerCount()).toBe(1);

            await module.publishGate(true);

            expect(proxy.dispose).toHaveBeenCalledTimes(1);
            // Nothing is left that could bring the bridge back up behind a closed gate.
            expect(jest.getTimerCount()).toBe(0);
        });

        it('does not let the bridge serve when the gate closes while its process spawns', async () => {
            const spawned = createDeferred<true>();
            proxy.run.mockImplementationOnce(async () => {
                await spawned.promise;
                proxy.running = true;

                return true;
            });
            const module = initBackgroundBridge(false);
            const loaded = module.onLoad();
            await flushPromises();
            expect(proxy.run).toHaveBeenCalledTimes(1);

            await module.publishGate(true);
            spawned.resolve(true);
            await loaded;

            expect(proxy.running).toBe(false);
            expect(proxy.request).not.toHaveBeenCalled();
        });

        it('stops the HID bridge when the message system disables the app, and does not start it again', async () => {
            const module = initBackgroundBridge(false);
            await module.onLoad();
            await module.requestHidBridge();
            expect(hidProxy.running).toBe(true);

            await module.publishGate(true);
            expect(hidProxy.running).toBe(false);

            await module.requestHidBridge();
            expect(hidProxy.run).toHaveBeenCalledTimes(1);
        });
    });
});
