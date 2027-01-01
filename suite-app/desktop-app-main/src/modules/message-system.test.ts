import { validJws, validJwsWithSequence10 } from '@suite-common/message-system/mocks';
import {
    FETCH_CHECK_INTERVAL_IN_MS,
    FETCH_INTERVAL_IN_MS,
    type MessageSeed,
} from '@suite-common/message-system-core';

import { mockTorSettings } from './in-app-browser/mocks/mockTorSettings';
import { initMessageSystem } from './message-system';
import { MainWindowProxy } from '../libs/main-window-proxy';

jest.mock('../ipcMain', () => ({ ipcMain: { handle: jest.fn(), on: jest.fn() } }));

const setup = (
    seed?: MessageSeed,
    running = false,
    startTor = jest.fn(() => Promise.resolve()),
) => {
    const mainWindowProxy = new MainWindowProxy();
    const fetch = jest.fn(() => Promise.resolve(new Response(validJws)));
    const resolveProxy = jest.fn(() => Promise.resolve('DIRECT'));
    const saveMessageSystem = jest.fn();

    const messages = initMessageSystem({
        mainWindowProxy,
        startTor,
        onCheckError: jest.fn(),
        session: { fetch, resolveProxy, getUserAgent: () => 'Suite' },
        store: {
            getTorSettings: () => mockTorSettings({ running }),
            getMessageSystem: () => seed,
            saveMessageSystem,
            resetMessageSystem: jest.fn(),
        },
    });
    messages.startBackground();

    return { messages, fetch, resolveProxy, saveMessageSystem, startTor };
};

describe('background message system', () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });
    afterEach(() => {
        jest.useRealTimers();
    });
    it('requires an earlier consent decision before starting Tor or downloading', async () => {
        const { fetch, startTor } = setup(undefined, true);
        await jest.advanceTimersByTimeAsync(FETCH_INTERVAL_IN_MS);
        expect(fetch).not.toHaveBeenCalled();
        expect(startTor).not.toHaveBeenCalled();
    });
    it('accepts a subsequent signed download with no renderer or IPC', async () => {
        const { messages, fetch, saveMessageSystem } = setup({ configSource: 'remote' });
        await jest.advanceTimersByTimeAsync(0);
        expect(saveMessageSystem).toHaveBeenLastCalledWith(
            expect.objectContaining({ currentSequence: 1 }),
        );
        fetch.mockResolvedValueOnce(new Response(validJwsWithSequence10));
        messages.startBackground();
        await jest.advanceTimersByTimeAsync(FETCH_INTERVAL_IN_MS);
        expect(fetch).toHaveBeenCalledTimes(2);
        expect(saveMessageSystem).toHaveBeenLastCalledWith(
            expect.objectContaining({ currentSequence: 10 }),
        );
    });
    it('remains closed after Tor startup rejects and cancels retries on shutdown', async () => {
        const startTor = jest.fn(() => Promise.reject(new Error('unavailable')));
        const { messages, fetch } = setup({}, true, startTor);
        await jest.advanceTimersByTimeAsync(FETCH_CHECK_INTERVAL_IN_MS);
        expect(fetch).not.toHaveBeenCalled();
        messages.stop();
        await jest.advanceTimersByTimeAsync(FETCH_INTERVAL_IN_MS);
        expect(startTor).toHaveBeenCalledTimes(2);
    });
    it('never sends directly when Tor is enabled and retries via SOCKS', async () => {
        const { fetch, startTor, resolveProxy } = setup({}, true);
        await jest.advanceTimersByTimeAsync(0);
        expect(startTor).toHaveBeenCalledTimes(1);
        expect(fetch).not.toHaveBeenCalled();
        resolveProxy.mockResolvedValue('SOCKS5 127.0.0.1:9050');
        await jest.advanceTimersByTimeAsync(FETCH_CHECK_INTERVAL_IN_MS);
        expect(fetch).toHaveBeenCalledTimes(1);
    });
});
