/**
 * Relays the store requests of the wardd Suite runs from its utility process to the renderer,
 * which keeps wardd's stores, and the renderer's answers back.
 */
import {
    type WardStorageOp,
    type WardStorageRequest,
    type WardStorageResult,
    wardStorageOp,
    wardStorageResponse,
} from '@suite/desktop-app-api';

import { ipcMain } from '../ipcMain';
import type { ILogger } from './logger';
import { type MainWindowProxy } from './main-window-proxy';

const LOG_PREFIX = 'ward-storage';

// Each layer waits longer than the one inside it: the renderer gives an upsert 20 s, and wardd's
// process waits for each operation a little longer than main. An open can be a cold start of
// Evolu in the renderer.
const TIMEOUT_MS: Record<WardStorageOp['op'], number> = {
    open: 30_000,
    rows: 10_000,
    upsert: 25_000,
    close: 2_000,
};

type ReadyPage = {
    webContentsId: number;
    generation: number;
};

type PendingRequest = {
    op: WardStorageOp['op'];
    startedAt: number;
    timer: ReturnType<typeof setTimeout>;
    resolve: (result: WardStorageResult) => void;
};

type IpcSender = {
    sender: Electron.WebContents;
    senderFrame: Electron.WebFrameMain | null;
};

export type WardStorageRelayDeps = {
    mainWindowProxy: MainWindowProxy;
    logger: ILogger;
};

export type WardStorageRelay = {
    /** Whether a page of the main window has said it serves wardd's stores. */
    isReady: () => boolean;
    /**
     * Checks a request from wardd's process and relays it to the ready page. Never rejects: every
     * failure is a result with a code.
     */
    request: (params: unknown) => Promise<WardStorageResult>;
};

export const createWardStorageRelay = (deps: WardStorageRelayDeps): WardStorageRelay => {
    const pendingRequests = new Map<string, PendingRequest>();
    let readyPage: ReadyPage | undefined;
    let generation = 0;
    let seq = 0;

    const settle = (id: string, result: WardStorageResult) => {
        const pending = pendingRequests.get(id);

        if (!pending) {
            return;
        }

        pendingRequests.delete(id);
        clearTimeout(pending.timer);
        // Never `error`: main's Sentry captures error logs. No store id, owner key, ward id or row.
        deps.logger.debug(
            LOG_PREFIX,
            `${pending.op} ${id} -> ${result.ok ? 'ok' : result.error} ${Date.now() - pending.startedAt} ms`,
        );
        pending.resolve(result);
    };

    // A page that sent `ready` ends with its document. Its pending requests fail, and the next
    // page answers the stores it never opened with `unknown_store`, so wardd opens them again.
    const endGeneration = (webContentsId: number) => {
        if (readyPage?.webContentsId !== webContentsId) {
            return;
        }

        readyPage = undefined;
        [...pendingRequests.keys()].forEach(id =>
            settle(id, { ok: false, error: 'renderer_unavailable' }),
        );
    };

    // Only the main frame of the main window serves the stores: no other window, no iframe.
    const isFromMainWindowMainFrame = ({ sender, senderFrame }: IpcSender) =>
        sender.id === deps.mainWindowProxy.getInstance()?.webContents.id &&
        senderFrame !== null &&
        senderFrame.processId === sender.mainFrame.processId &&
        senderFrame.routingId === sender.mainFrame.routingId;

    deps.mainWindowProxy.on('init', mainWindow => {
        const { webContents } = mainWindow;
        const webContentsId = webContents.id;

        // A page ends once another document replaces it, not when a navigation starts: Suite's
        // will-navigate guard cancels most navigations after they start, and the page that lives
        // on never says ready again. Electron emits this before the new document can say ready.
        // Same-document navigations do not emit it, and the first load of a window ends nothing.
        webContents.on('did-navigate', () => endGeneration(webContentsId));
        // Emitted instead of did-navigate when an error page replaces the page (a reload that
        // fails); a cancelled navigation emits neither.
        webContents.on(
            'did-fail-provisional-load',
            (_event, _errorCode, _errorDescription, _validatedUrl, isMainFrame) => {
                if (isMainFrame) {
                    endGeneration(webContentsId);
                }
            },
        );
        webContents.on('render-process-gone', () => endGeneration(webContentsId));
        webContents.on('destroyed', () => endGeneration(webContentsId));
    });

    ipcMain.handle('ward-storage/ready', event => {
        if (!isFromMainWindowMainFrame(event)) {
            deps.logger.debug(LOG_PREFIX, 'ignored ready from another frame');

            return;
        }

        // The same document says it again.
        if (readyPage?.webContentsId === event.sender.id) {
            return;
        }

        generation++;
        readyPage = { webContentsId: event.sender.id, generation };
        deps.logger.debug(LOG_PREFIX, `page ready (generation ${generation})`);
    });

    ipcMain.handle('ward-storage/response', (event, response) => {
        if (!isFromMainWindowMainFrame(event)) {
            return;
        }

        const parsed = wardStorageResponse.safeParse(response);

        if (!parsed.success) {
            deps.logger.debug(LOG_PREFIX, 'dropped a malformed answer');

            return;
        }

        const { id, ...result } = parsed.data;

        if (!pendingRequests.has(id)) {
            deps.logger.debug(LOG_PREFIX, 'dropped an answer nothing waits for');

            return;
        }

        settle(id, result);
    });

    const send = (request: WardStorageRequest) => {
        const mainWindow = deps.mainWindowProxy.getInstance();

        if (mainWindow === undefined || mainWindow.webContents.id !== readyPage?.webContentsId) {
            return false;
        }

        mainWindow.webContents.send('ward-storage/request', request);

        return true;
    };

    const request: WardStorageRelay['request'] = params => {
        const parsed = wardStorageOp.safeParse(params);

        if (!parsed.success) {
            return Promise.resolve({ ok: false, error: 'bad_request' });
        }

        if (readyPage === undefined) {
            return Promise.resolve({ ok: false, error: 'renderer_unavailable' });
        }

        const op = parsed.data;
        const id = `${readyPage.generation}-${++seq}`;

        return new Promise(resolve => {
            pendingRequests.set(id, {
                op: op.op,
                startedAt: Date.now(),
                timer: setTimeout(
                    () => settle(id, { ok: false, error: 'timeout' }),
                    TIMEOUT_MS[op.op],
                ),
                resolve,
            });

            // Sent at once, before anything else can run, so one store's requests reach the
            // renderer in the order wardd made them.
            try {
                if (!send({ ...op, id })) {
                    settle(id, { ok: false, error: 'renderer_unavailable' });
                }
            } catch {
                settle(id, { ok: false, error: 'renderer_unavailable' });
            }
        });
    };

    return {
        isReady: () => readyPage !== undefined,
        request,
    };
};
