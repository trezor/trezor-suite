import { CONFIG_URL_REMOTE, FETCH_CHECK_INTERVAL_IN_MS } from '@suite-common/message-system-core';

import { mockTorSettings } from './in-app-browser/mocks/mockTorSettings';
import { init } from './message-system';
import { MainWindowProxy } from '../libs/main-window-proxy';
import type { StrictBrowserWindow } from '../typed-electron';

const session = {
    resolveProxy: jest.fn<Promise<string>, [string]>(),
    fetch: jest.fn(() =>
        Promise.resolve({ ok: true, text: () => Promise.resolve('signed config') }),
    ),
};
const event = { sender: { session, getUserAgent: () => 'Suite' } };
let fetchConfig: (ipcEvent: typeof event) => Promise<string>;
let startPolling: () => void;

jest.mock('../ipcMain', () => ({
    ipcMain: {
        handle: (_channel: string, handler: typeof fetchConfig) => {
            fetchConfig = handler;
        },
        on: (_channel: string, handler: typeof startPolling) => {
            startPolling = handler;
        },
    },
}));

describe('desktop message system', () => {
    const setup = (running = false) => {
        const mainWindowProxy = new MainWindowProxy();
        const send = jest.fn();
        mainWindowProxy.setInstance({
            isDestroyed: () => false,
            webContents: { isDestroyed: () => false, send },
        } as unknown as StrictBrowserWindow);
        init({ mainWindowProxy, store: { getTorSettings: () => mockTorSettings({ running }) } });

        return { mainWindowProxy, send };
    };

    afterEach(() => {
        jest.useRealTimers();
        jest.clearAllMocks();
    });

    it('does nothing until requested and runs a single check interval for the current window', () => {
        jest.useFakeTimers();
        const { send, mainWindowProxy } = setup();
        jest.advanceTimersByTime(FETCH_CHECK_INTERVAL_IN_MS);
        expect(send).not.toHaveBeenCalled();
        startPolling();
        startPolling();
        jest.advanceTimersByTime(FETCH_CHECK_INTERVAL_IN_MS);
        expect(send).toHaveBeenCalledTimes(1);
        expect(send).toHaveBeenCalledWith('message-system/check');
        expect(session.fetch).not.toHaveBeenCalled();
        mainWindowProxy.destroyInstance();
        expect(jest.getTimerCount()).toBe(0);
    });

    it('shares an in-flight download across reloads and releases it after completion', async () => {
        setup();
        await expect(Promise.all([fetchConfig(event), fetchConfig(event)])).resolves.toEqual([
            'signed config',
            'signed config',
        ]);
        expect(session.fetch).toHaveBeenCalledTimes(1);
        expect(session.fetch).toHaveBeenCalledWith(
            CONFIG_URL_REMOTE.develop,
            expect.objectContaining({ credentials: 'omit', headers: { 'User-Agent': 'Suite' } }),
        );
        await fetchConfig(event);
        expect(session.fetch).toHaveBeenCalledTimes(2);
    });

    it('does not send a direct request while the Tor session is starting', async () => {
        setup(true);
        session.resolveProxy
            .mockResolvedValueOnce('DIRECT')
            .mockResolvedValueOnce('SOCKS5 127.0.0.1:9050');
        await expect(fetchConfig(event)).rejects.toThrow('Tor proxy is not ready');
        expect(session.fetch).not.toHaveBeenCalled();
        await expect(fetchConfig(event)).resolves.toBe('signed config');
    });
});
