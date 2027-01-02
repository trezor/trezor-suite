import { EventEmitter } from 'events';

import { mockTorSettings } from './in-app-browser/mocks/mockTorSettings';
import type { Dependencies } from './module';
import { init } from './tor';

const mockSession = { setProxy: jest.fn(), closeAllConnections: jest.fn() };
const mockProcess = {
    getPort: () => 9050,
    start: jest.fn(),
    stop: jest.fn(),
    status: jest.fn(),
    torController: Object.assign(new EventEmitter(), { stop: jest.fn() }),
};
const mockListeners = new Map<string, () => Promise<void>>();
jest.mock('electron', () => ({
    session: {
        get defaultSession() {
            return mockSession;
        },
        fromPartition: () => mockSession,
    },
}));
jest.mock('../typed-electron', () => ({ app: { getPath: () => '/tmp' } }));
jest.mock('../ipcMain', () => ({
    ipcMain: {
        handle: jest.fn(),
        on: (name: string, handler: () => Promise<void>) => mockListeners.set(name, handler),
    },
}));
jest.mock('../libs/processes/TorProcess', () => ({ TorProcess: jest.fn(() => mockProcess) }));
jest.mock('../libs/processes/TorExternalProcess', () => ({ TorExternalProcess: jest.fn() }));
jest.mock('@trezor/node-utils', () => ({ getFreePort: () => [9050, 9051] }));
jest.mock('@sentry/electron/main', () => ({}));
jest.mock('@trezor/blockchain-core', () => ({}));

it('shares startup, replays completion to a late window and restarts a dead process', async () => {
    let settings = mockTorSettings({ running: true });
    const send = jest.fn();
    const deps = {
        mainWindowProxy: { getInstance: () => ({ webContents: { send } }) },
        store: {
            getTorSettings: () => settings,
            setTorSettings: (next: TorSettings) => {
                settings = next;
            },
        },
        mainThreadEmitter: { on: jest.fn(), emit: jest.fn() },
        logger: { info: jest.fn(), debug: jest.fn() },
    } as unknown as Dependencies;
    const tor = init(deps);
    const dead = { service: false, process: false };
    mockProcess.status
        .mockResolvedValueOnce(dead)
        .mockResolvedValue({ service: true, process: true });
    await Promise.all([tor.ensureReady(), tor.ensureReady()]);
    expect(mockProcess.start).toHaveBeenCalledTimes(1);
    send.mockClear();
    expect(await tor.onLoad()).toEqual({ shouldRunTor: true });
    await mockListeners.get('tor/get-status')?.();
    expect(send).toHaveBeenCalledWith(
        'tor/bootstrap',
        expect.objectContaining({ progress: { current: 100, total: 100 } }),
    );
    mockProcess.status.mockResolvedValueOnce(dead);
    await tor.ensureReady();
    expect(mockProcess.start).toHaveBeenCalledTimes(2);
    await tor.onQuit();
});
