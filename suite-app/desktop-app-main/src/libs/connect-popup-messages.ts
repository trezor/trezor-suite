/**
 * Shared deferred message store for connect-popup responses.
 * Used by both connect-ws (WebSocket) and mcp-server (MCP) modules
 * to route responses from the renderer back to the correct caller.
 */
import type { ConnectPopupResponse } from '@suite/desktop-app-api';
import { type Deferred, createDeferred, resolveAfter } from '@trezor/utils';

import { ipcMain } from '../ipcMain';
import type { ILogger } from './logger';
import type { MainWindowProxy } from './main-window-proxy';

const LOG_PREFIX = 'connect-popup-messages';

const messages: Record<string, Deferred<any>> = {};
let initialized = false;
// Set when the renderer has registered its popup listeners and called connect-popup/ready. A call
// that arrives earlier waits for it instead of being sent to a renderer that cannot receive it.
let rendererReady = false;
let rendererReadyDeferred: Deferred<void> | undefined;

const DEFERRED_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes

export const addMessage = (id: string): Deferred<any> => {
    const deferred = createDeferred();
    messages[id] = deferred;

    const timer = setTimeout(() => {
        if (messages[id]) {
            delete messages[id];
            deferred.reject(new Error('connect-popup response timeout'));
        }
    }, DEFERRED_TIMEOUT_MS);

    // Swallow on this internal cleanup branch: the real awaiter handles the rejection on its own
    // branch; without the catch, a rejected deferred (timeout, or rejectMessage on disconnect)
    // would surface here as an unhandled promise rejection.
    deferred.promise.finally(() => clearTimeout(timer)).catch(() => {});

    return deferred;
};

export const deleteMessage = (id: string) => {
    delete messages[id];
};

/**
 * Settle a pending message with an error before removing it. Unlike deleteMessage, this rejects
 * the deferred so any `await deferred.promise` unblocks (and releases its closure) instead of
 * hanging forever — the timeout would otherwise no-op once the entry is gone.
 */
export const rejectMessage = (id: string, error: Error) => {
    const deferred = messages[id];
    if (!deferred) return;
    delete messages[id];
    deferred.reject(error);
};

/** The renderer has mounted, registered its listeners and can receive a call. */
export const markRendererReady = () => {
    rendererReady = true;
    rendererReadyDeferred?.resolve();
    rendererReadyDeferred = undefined;
};

/** The window is being created or reloaded, so the renderer has to say it is ready again. */
export const setRendererNotReady = () => {
    rendererReady = false;
};

/**
 * Resolves when the renderer listens, or after `timeoutMs`. Returns whether it is ready, so a
 * caller can answer instead of waiting for a response that would never come.
 */
export const waitForRendererReady = async (timeoutMs: number) => {
    if (!rendererReady) {
        rendererReadyDeferred ??= createDeferred<void>();
        // Abort the timeout once the race settles, so it does not outlive a renderer that got ready.
        const timeout = new AbortController();
        await Promise.race([
            rendererReadyDeferred.promise,
            resolveAfter(timeoutMs, timeout.signal).catch(() => {}),
        ]).finally(() => timeout.abort());
    }

    return rendererReady;
};
/**
 * Register the shared IPC handlers for connect-popup/response and connect-popup/ready, and keep
 * the renderer readiness current. Must be called exactly once, before any connect-popup calls are
 * made.
 */
export const initConnectPopupResponseHandler = (
    logger: ILogger,
    mainWindowProxy: MainWindowProxy,
) => {
    if (initialized) return;
    initialized = true;

    // A new or reloaded window has no listener until the renderer mounts and calls
    // connect-popup/ready, so a call that arrives in between has to wait for that.
    mainWindowProxy.on('init', window => {
        setRendererNotReady();
        // Not did-start-loading: it also fires for an iframe, a same-document navigation or a
        // navigation the will-navigate guard blocks. The page that said it is ready keeps running
        // after those and does not say it again.
        window.webContents.on('did-navigate', () => setRendererNotReady());
        window.webContents.on('render-process-gone', () => setRendererNotReady());
    });
    mainWindowProxy.on('destroy', () => setRendererNotReady());

    ipcMain.handle('connect-popup/response', (_, response: ConnectPopupResponse) => {
        const success = (response as { success?: boolean })?.success;
        logger.info(
            LOG_PREFIX,
            `received response from popup (id=${response?.id}, success=${success})`,
        );

        if (!response || typeof response.id !== 'string') {
            logger.error(LOG_PREFIX, 'invalid response from popup');

            return;
        }

        const deferred = messages[response.id];
        if (!deferred) {
            logger.error(LOG_PREFIX, 'no deferred message found');

            return;
        }

        delete messages[response.id];
        deferred.resolve(response);
    });

    ipcMain.handle('connect-popup/ready', () => {
        markRendererReady();
    });
};
