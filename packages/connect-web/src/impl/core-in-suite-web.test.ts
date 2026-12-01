import * as ERRORS from '@trezor/connect-common/src/constants/errors';
import { createErrorMessage } from '@trezor/connect-common/src/events';
import { type ConnectImpl, TrezorConnectDynamic } from '@trezor/connect-common/src/impl/dynamic';
import type { ConnectDynamicSettings } from '@trezor/connect-common/src/types';

import { CoreInSuiteWeb } from './core-in-suite-web';

const SUITE_WEB_ERROR_TAB_URL =
    'https://suite.trezor.io/web/connect-popup/?connect-popup-err=env-not-supported';

type TabMock = {
    id: number;
    windowId: number;
    url?: string;
    pendingUrl?: string;
    status: 'loading' | 'complete';
};
type TabUpdateListener = (tabId: number, changeInfo: object, tab: TabMock) => void;

const installChromeMock = (extensionOrigin: string, platformOs = 'mac') => {
    const tabs = new Map<number, TabMock>();
    let lastTabId = 0;
    const runtime: {
        id: string;
        getURL: (path: string) => string;
        onMessage: { addListener: jest.Mock; removeListener: jest.Mock };
        getPlatformInfo: (callback: (platformInfo: { os: string }) => void) => void;
        lastError?: { message: string };
    } = {
        id: 'test-extension-id',
        getURL: (path: string) => `${extensionOrigin}/${path}`,
        onMessage: { addListener: jest.fn(), removeListener: jest.fn() },
        getPlatformInfo: callback => setTimeout(() => callback({ os: platformOs })),
    };
    const tabUpdateListeners: TabUpdateListener[] = [];
    // Like the real API, the callbacks run asynchronously. Firefox hides the URL of a new tab
    // until its page starts loading, see `loadTab`.
    const createTab = jest.fn(({ url }: { url: string }, callback: (tab: TabMock) => void) => {
        lastTabId++;
        const tab: TabMock = { id: lastTabId, windowId: 1, pendingUrl: url, status: 'loading' };
        tabs.set(tab.id, tab);
        setTimeout(() => callback(tab));
    });
    const loadTab = (tabId: number) => {
        const tab = tabs.get(tabId);
        if (!tab) return;

        tab.url = tab.pendingUrl;
        tab.status = 'complete';
        tabUpdateListeners.forEach(listener => listener(tabId, { status: 'complete' }, tab));
    };
    const getTab = (tabId: number, callback: (tab?: TabMock) => void) =>
        setTimeout(() => {
            const tab = tabs.get(tabId);
            if (!tab) {
                runtime.lastError = { message: `No tab with id: ${tabId}` };
                callback();
                runtime.lastError = undefined;

                return;
            }
            callback(tab);
        });
    const updateTab = jest.fn(
        (tabId: number, { url }: { url?: string }, callback: (tab?: TabMock) => void) => {
            const tab = tabs.get(tabId);
            if (tab && url) tab.url = url;
            setTimeout(() => callback(tab));
        },
    );
    const updateWindow = jest.fn((_windowId: number, _properties: object, callback: () => void) => {
        setTimeout(callback);
    });

    (globalThis as any).chrome = {
        runtime,
        tabs: {
            create: createTab,
            get: getTab,
            update: updateTab,
            onUpdated: {
                addListener: (listener: TabUpdateListener) => tabUpdateListeners.push(listener),
            },
        },
        windows: { update: updateWindow },
    };

    return { createTab, updateTab, updateWindow, tabs, loadTab };
};

// The tab opens after the failed call has resolved, through several extension API callbacks.
const waitForErrorTab = async () => {
    for (let turn = 0; turn < 10; turn++) {
        await new Promise(resolve => setTimeout(resolve, 0));
    }
};

type DesktopMockState = {
    isRunning: boolean;
    unsupportedMethod?: string;
};

const createDesktopMock = (state: DesktopMockState) => {
    const getConnectionMissing = () => ERRORS.TypedError('Desktop_ConnectionMissing');
    const desktop: ConnectImpl = {
        init: jest.fn(() =>
            state.isRunning ? Promise.resolve() : Promise.reject(getConnectionMissing()),
        ),
        call: jest.fn(({ method }) => {
            if (!state.isRunning) {
                return Promise.resolve(createErrorMessage(getConnectionMissing()));
            }
            if (method === state.unsupportedMethod) {
                return Promise.resolve(createErrorMessage(ERRORS.TypedError('Method_Unsupported')));
            }

            return Promise.resolve({ success: true, payload: {} });
        }),
        cancel: jest.fn(),
        dispose: jest.fn(() => Promise.resolve()),
    };

    return desktop;
};

const initConnect = (
    desktopState: DesktopMockState,
    coreMode?: ConnectDynamicSettings['coreMode'],
) => {
    const desktop = createDesktopMock(desktopState);
    const connect = new TrezorConnectDynamic({
        implementations: {
            'core-in-suite-desktop': desktop,
            'core-in-suite-web': new CoreInSuiteWeb(),
        },
    });
    const init = connect.init({
        env: 'webextension',
        coreMode,
        manifest: { email: 'test@example.com', appName: 'test', appUrl: 'https://example.com' },
    });

    return { connect, desktop, init };
};

describe('CoreInSuiteWeb in a Firefox webextension', () => {
    afterEach(() => {
        delete (globalThis as any).chrome;
    });

    it('stays on Suite desktop and opens no tab during init', async () => {
        const { createTab } = installChromeMock('moz-extension://test-uuid');
        const { init } = initConnect({ isRunning: false });

        await expect(init).resolves.toBeUndefined();
        await waitForErrorTab();
        expect(createTab).not.toHaveBeenCalled();
    });

    it('opens the Suite Web error screen when Suite desktop stops, and brings it back for later calls', async () => {
        const { createTab, updateTab, updateWindow, loadTab } = installChromeMock(
            'moz-extension://test-uuid',
        );
        const desktopState = { isRunning: true };
        const { connect, init } = initConnect(desktopState);
        await init;

        await expect(connect.call({ method: 'getFeatures' })).resolves.toMatchObject({
            success: true,
        });

        // Suite desktop quit after init, so the tab opens only after the fallback to Suite Web failed.
        desktopState.isRunning = false;
        await expect(connect.call({ method: 'getFeatures' })).resolves.toMatchObject({
            success: false,
            error: { code: 'Desktop_ConnectionMissing' },
        });
        await waitForErrorTab();
        expect(createTab).toHaveBeenCalledTimes(1);
        expect(createTab).toHaveBeenCalledWith(
            { url: SUITE_WEB_ERROR_TAB_URL },
            expect.any(Function),
        );
        loadTab(1);

        // Suite desktop started without a new init.
        desktopState.isRunning = true;
        await expect(connect.call({ method: 'getFeatures' })).resolves.toMatchObject({
            success: true,
        });
        expect(createTab).toHaveBeenCalledTimes(1);

        // Suite desktop quit again.
        desktopState.isRunning = false;
        await expect(connect.call({ method: 'getFeatures' })).resolves.toMatchObject({
            success: false,
            error: { code: 'Desktop_ConnectionMissing' },
        });
        await waitForErrorTab();
        expect(createTab).toHaveBeenCalledTimes(1);
        expect(updateTab).toHaveBeenCalledWith(
            1,
            { url: SUITE_WEB_ERROR_TAB_URL, active: true },
            expect.any(Function),
        );
        expect(updateWindow).toHaveBeenLastCalledWith(1, { focused: true }, expect.any(Function));
    });

    it('brings back an error tab that is still loading without loading it again', async () => {
        const { createTab, updateTab } = installChromeMock('moz-extension://test-uuid');
        const { connect, init } = initConnect({ isRunning: false });
        await init;

        await connect.call({ method: 'getFeatures' });
        await waitForErrorTab();

        await connect.call({ method: 'getFeatures' });
        await waitForErrorTab();
        expect(createTab).toHaveBeenCalledTimes(1);
        expect(updateTab).toHaveBeenCalledWith(1, { active: true }, expect.any(Function));
    });

    it('opens a new error tab when the user closed it or left Suite Web', async () => {
        const { createTab, tabs } = installChromeMock('moz-extension://test-uuid');
        const { connect, init } = initConnect({ isRunning: false });
        await init;

        await connect.call({ method: 'getFeatures' });
        await waitForErrorTab();
        tabs.delete(1);

        await connect.call({ method: 'getFeatures' });
        await waitForErrorTab();
        expect(createTab).toHaveBeenCalledTimes(2);
        tabs.set(2, { id: 2, windowId: 1, url: 'https://example.com/', status: 'complete' });

        await connect.call({ method: 'getFeatures' });
        await waitForErrorTab();
        expect(createTab).toHaveBeenCalledTimes(3);
    });

    it('opens a new error tab when the user went on to another Suite Web page in it', async () => {
        const { createTab, updateTab, tabs } = installChromeMock('moz-extension://test-uuid');
        const { connect, init } = initConnect({ isRunning: false });
        await init;

        await connect.call({ method: 'getFeatures' });
        await waitForErrorTab();
        tabs.set(1, {
            id: 1,
            windowId: 1,
            url: 'https://suite.trezor.io/web/accounts',
            status: 'complete',
        });

        await connect.call({ method: 'getFeatures' });
        await waitForErrorTab();
        expect(createTab).toHaveBeenCalledTimes(2);
        expect(updateTab).not.toHaveBeenCalled();
    });

    it('opens a new error tab when the user opens another site in it, also while that site loads', async () => {
        const { createTab, updateTab, tabs, loadTab } = installChromeMock(
            'moz-extension://test-uuid',
        );
        const { connect, init } = initConnect({ isRunning: false });
        await init;

        await connect.call({ method: 'getFeatures' });
        await waitForErrorTab();
        // With the "tabs" permission, Firefox shows the URL of the other site.
        tabs.set(1, { id: 1, windowId: 1, url: 'https://example.com/', status: 'loading' });

        await connect.call({ method: 'getFeatures' });
        await waitForErrorTab();
        expect(createTab).toHaveBeenCalledTimes(2);

        // Without it, Firefox hides that URL.
        loadTab(2);
        tabs.set(2, { id: 2, windowId: 1, status: 'loading' });

        await connect.call({ method: 'getFeatures' });
        await waitForErrorTab();
        expect(createTab).toHaveBeenCalledTimes(3);
        expect(updateTab).not.toHaveBeenCalled();
    });

    it('answers a failed call and opens the error tab when another onCallFailed hook throws', async () => {
        const { createTab } = installChromeMock('moz-extension://test-uuid');
        const { connect, desktop, init } = initConnect({ isRunning: false });
        await init;
        desktop.onCallFailed = () => {
            throw new Error('Hook failed');
        };
        const consoleWarn = jest.spyOn(console, 'warn').mockImplementation(() => {});

        await expect(connect.call({ method: 'getFeatures' })).resolves.toMatchObject({
            success: false,
            error: { code: 'Desktop_ConnectionMissing' },
        });
        await waitForErrorTab();
        expect(createTab).toHaveBeenCalledTimes(1);
        consoleWarn.mockRestore();
    });

    it('stays on Suite desktop and opens one error tab when calls overlap', async () => {
        const { createTab } = installChromeMock('moz-extension://test-uuid');
        const { connect, init } = initConnect({ isRunning: false });
        await init;

        const responses = await Promise.all([
            connect.call({ method: 'getFeatures' }),
            connect.call({ method: 'getFeatures' }),
        ]);
        const nextResponse = await connect.call({ method: 'getFeatures' });

        [...responses, nextResponse].forEach(response =>
            expect(response).toMatchObject({
                success: false,
                error: { code: 'Desktop_ConnectionMissing' },
            }),
        );
        await waitForErrorTab();
        expect(createTab).toHaveBeenCalledTimes(1);
    });

    it('opens no error tab on Android, where Suite desktop does not run', async () => {
        const { createTab } = installChromeMock('moz-extension://test-uuid', 'android');
        const { connect, init } = initConnect({ isRunning: false });
        await init;

        await expect(connect.call({ method: 'getFeatures' })).resolves.toMatchObject({
            success: false,
            error: { code: 'Desktop_ConnectionMissing' },
        });
        await waitForErrorTab();
        expect(createTab).not.toHaveBeenCalled();
    });

    it('keeps the Suite desktop connection and its error when it does not know the method', async () => {
        const { createTab } = installChromeMock('moz-extension://test-uuid');
        const { connect, desktop, init } = initConnect({
            isRunning: true,
            unsupportedMethod: 'getFeatures',
        });
        await init;

        await expect(connect.call({ method: 'getFeatures' })).resolves.toMatchObject({
            success: false,
            error: { code: 'Method_Unsupported' },
        });
        expect(desktop.dispose).not.toHaveBeenCalled();
        await waitForErrorTab();
        expect(createTab).not.toHaveBeenCalled();
    });

    it('fails init with coreMode suite-web', async () => {
        const { createTab } = installChromeMock('moz-extension://test-uuid');
        const { init } = initConnect({ isRunning: true }, 'suite-web');

        await expect(init).rejects.toMatchObject({
            code: 'Handshake_Error',
            message: 'env-not-supported',
        });
        await waitForErrorTab();
        expect(createTab).not.toHaveBeenCalled();
    });
});

describe('CoreInSuiteWeb in a Chrome webextension', () => {
    afterEach(() => {
        delete (globalThis as any).chrome;
    });

    it('does not open the Suite Web error screen for Desktop_ConnectionMissing', async () => {
        const { createTab } = installChromeMock('chrome-extension://test-id');
        const core = new CoreInSuiteWeb();

        await expect(
            core.init({
                env: 'webextension',
                version: '10.0.0',
                manifest: {
                    email: 'test@example.com',
                    appName: 'test',
                    appUrl: 'https://example.com',
                },
            }),
        ).resolves.toBeUndefined();
        core.onCallFailed({ code: 'Desktop_ConnectionMissing', message: '' });

        await waitForErrorTab();
        expect(createTab).not.toHaveBeenCalled();
    });
});
