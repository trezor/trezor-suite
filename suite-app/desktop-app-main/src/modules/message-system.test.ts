import { validJws, validJwsWithSequence10 } from '@suite-common/message-system/mocks';
import {
    FETCH_CHECK_INTERVAL_IN_MS,
    FETCH_INTERVAL_IN_MS,
} from '@suite-common/message-system-core';

import { mockTorSettings } from './in-app-browser/mocks/mockTorSettings';
import { initMessageSystem } from './message-system';
import { MainWindowProxy } from '../libs/main-window-proxy';
import type { Store } from '../libs/store';

jest.mock('../ipcMain', () => ({ ipcMain: { handle: jest.fn(), on: jest.fn() } }));
jest.mock('@suite-common/message-system/files/config.v1', () => ({
    jws: jest.requireActual('@suite-common/message-system/mocks').validJws,
}));

const setup = (running = false, saved?: ReturnType<Store['getMessageSystem']>) => {
    const fetch = jest.fn(() => Promise.resolve(new Response(validJws)));
    const resolveProxy = jest.fn(() => Promise.resolve('DIRECT'));
    const saveMessageSystem = jest.fn();
    const resetMessageSystem = jest.fn();
    const ensureTorReady = jest.fn(() => Promise.resolve());
    const messages = initMessageSystem({
        ensureTorReady,
        mainWindowProxy: new MainWindowProxy(),
        onCheckError: jest.fn(),
        session: { fetch, resolveProxy, getUserAgent: () => 'Suite' },
        store: {
            saveMessageSystem,
            resetMessageSystem,
            getMessageSystem: () => saved,
            getTorSettings: () => mockTorSettings({ running }),
        },
    });

    return { messages, fetch, ensureTorReady, resolveProxy, saveMessageSystem, resetMessageSystem };
};
const seed = { configSource: 'remote', currentSequence: 0, dismissedMessages: {} } as const;
describe('desktop message owner', () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });
    afterEach(() => {
        jest.useRealTimers();
    });
    it('does not bootstrap Tor or download in a legacy headless profile', async () => {
        const { messages, fetch, ensureTorReady } = setup(true);
        messages.startBackground();
        messages.check();
        await jest.advanceTimersByTimeAsync(FETCH_INTERVAL_IN_MS);
        expect(ensureTorReady).not.toHaveBeenCalled();
        expect(fetch).not.toHaveBeenCalled();
    });
    it('starts without a window, coalesces wake and reconnect and observes freshness', async () => {
        const { messages, fetch, saveMessageSystem } = setup(false, {
            analyticsDecision: false,
            seed: { ...seed, currentSequence: 1, signedConfig: validJws },
        });
        fetch.mockRejectedValueOnce(new Error('offline'));
        messages.startBackground();
        messages.startBackground();
        await jest.advanceTimersByTimeAsync(0);
        expect(fetch).toHaveBeenCalledTimes(1);
        fetch.mockResolvedValueOnce(new Response(validJwsWithSequence10));
        messages.check();
        messages.check();
        await jest.advanceTimersByTimeAsync(0);
        expect(saveMessageSystem).toHaveBeenLastCalledWith(
            false,
            expect.objectContaining({ currentSequence: 10 }),
        );
        messages.check();
        expect((await messages.connect(seed)).state.currentSequence).toBe(10);
        expect(fetch).toHaveBeenCalledTimes(2);
        jest.setSystemTime(Date.now() + FETCH_INTERVAL_IN_MS);
        messages.check();
        await jest.advanceTimersByTimeAsync(0);
        expect(fetch).toHaveBeenCalledTimes(3);
        messages.stop();
    });
    it('keeps one schedule and one request across reconnects and continues without the window', async () => {
        const { messages, fetch } = setup();
        messages.confirm(false);
        await Promise.all([messages.connect(seed), messages.connect(seed)]);
        messages.detach();
        await messages.connect(seed);
        expect(fetch).toHaveBeenCalledTimes(1);
        messages.detach();
        fetch.mockResolvedValueOnce(new Response(validJwsWithSequence10));
        await jest.advanceTimersByTimeAsync(FETCH_INTERVAL_IN_MS);
        expect(fetch).toHaveBeenCalledTimes(2);
        expect((await messages.connect(seed)).state.currentSequence).toBe(10);
        messages.stop();
        expect(jest.getTimerCount()).toBe(0);
    });
    it('rejects an obsolete bundle offline and restores the floor after reconnect', async () => {
        const { messages, fetch } = setup();
        messages.confirm(false);
        fetch.mockRejectedValueOnce(new Error('offline'));
        const legacy = { ...seed, currentSequence: 10, signedConfig: 'broken' };
        expect((await messages.connect(legacy)).state.config).toBeNull();
        fetch.mockResolvedValueOnce(new Response(validJwsWithSequence10));
        await jest.advanceTimersByTimeAsync(FETCH_CHECK_INTERVAL_IN_MS);
        expect((await messages.connect(legacy)).state.config?.sequence).toBe(10);
        messages.stop();
    });
    it('rechecks the daemon after a successful download and rejects a proxy with DIRECT fallback', async () => {
        const { messages, fetch, resolveProxy, ensureTorReady } = setup(true);
        messages.confirm(false);
        resolveProxy.mockResolvedValue('SOCKS5 127.0.0.1:9050');
        await messages.connect(seed);
        ensureTorReady.mockRejectedValueOnce(new Error('Daemon exited'));
        await jest.advanceTimersByTimeAsync(FETCH_INTERVAL_IN_MS);
        expect(fetch).toHaveBeenCalledTimes(1);
        resolveProxy.mockResolvedValueOnce('SOCKS5 127.0.0.1:9050; DIRECT');
        await jest.advanceTimersByTimeAsync(FETCH_CHECK_INTERVAL_IN_MS);
        expect(fetch).toHaveBeenCalledTimes(1);
        await jest.advanceTimersByTimeAsync(FETCH_CHECK_INTERVAL_IN_MS);
        expect(fetch).toHaveBeenCalledTimes(2);
        messages.stop();
    });
    it('never sends directly when Tor is enabled', async () => {
        const { messages, fetch, resolveProxy } = setup(true);
        messages.confirm(true);
        await messages.connect(seed);
        expect(fetch).not.toHaveBeenCalled();
        resolveProxy.mockResolvedValue('SOCKS5 127.0.0.1:9050');
        await jest.advanceTimersByTimeAsync(FETCH_CHECK_INTERVAL_IN_MS);
        expect(fetch).toHaveBeenCalledTimes(1);
        messages.stop();
    });
});

it('requires a decision independently of connect and invalidates pending work on reset', async () => {
    const { messages, fetch, saveMessageSystem, resetMessageSystem } = setup();
    await expect(messages.connect(seed)).rejects.toThrow('Pending analytics decision');
    expect(fetch).not.toHaveBeenCalled();
    messages.confirm(false);
    const connecting = messages.connect(seed);
    expect(saveMessageSystem).toHaveBeenCalledWith(false, seed);
    messages.reset();
    await connecting;
    expect(resetMessageSystem).toHaveBeenCalledTimes(1);
    expect(saveMessageSystem).toHaveBeenCalledTimes(1);
    await expect(messages.connect(seed)).rejects.toThrow('Pending analytics decision');
});
