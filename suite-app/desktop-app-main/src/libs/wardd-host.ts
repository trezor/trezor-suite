/**
 * Runs Suite's own wardd in a utility process. The first WARD call that needs it starts it, once
 * a page of the main window serves wardd's stores, and it stops when that window's renderer ends
 * or the app quits.
 */
import { randomBytes } from 'crypto';
import path from 'path';

import { wardStorageOp } from '@suite/desktop-app-api';
import type { InterceptedEvent } from '@trezor/request-manager';
import { type Result, err, ok } from '@trezor/type-utils';

import type { HostedWarddPaths } from './local-wardd';
import type { ILogger } from './logger';
import { ThreadProxy } from './thread-proxy';
import type { WardStorageRelay } from './ward-storage-relay';
import type { WarddStopTrigger, WarddThreadParams, WarddThreadWm } from './wardd-thread-params';
import type { MainThreadEmitter } from '../modules/module';

const LOG_PREFIX = 'wardd-host';

// A wardd that keeps failing is left off until Suite restarts, and its WARD calls fail open.
const MAX_FAILURES = 3;
const FAILURE_WINDOW_MS = 10 * 60_000;

// Both fit next to the rest of the app's 5 s quit.
const THREAD_STOP_TIMEOUT_MS = 2_000;
const EXIT_TIMEOUT_MS = 1_000;

const NOT_READY = 'the Suite window is not ready for WARD';
const STOPPED_AFTER_FAILURES = 'wardd stopped after repeated failures';

// `lockDataDir` of @trezor/wardd keeps its lock under this name in the data directory.
const WARDD_LOCK_FILE = 'wardd.lock';

const LOCAL_WM_URL = /^http:\/\/(?:127\.0\.0\.1|localhost):\d{1,5}\/?$/;

export type WarddDevKnobsEnv = {
    /** `dev` (the default), `none`, or `http://127.0.0.1:<port>` / `http://localhost:<port>`. */
    SUITE_WARDD_WM?: string;
    /** An absolute file wardd appends its verbose log to. */
    SUITE_WARDD_LOG?: string;
};

export type WarddDevKnobs = {
    wm: WarddThreadWm;
    logFile?: string;
};

export type GetWarddDevKnobsParams = {
    env: WarddDevKnobsEnv;
    isDevEnv: boolean;
};

const parseWm = (value: string | undefined): WarddThreadWm | undefined => {
    if (value === undefined || value === 'dev') return 'dev';
    if (value === 'none') return 'none';
    if (LOCAL_WM_URL.test(value)) return { url: value };

    return undefined;
};

/** Development settings of Suite's own wardd. Other builds always take the defaults. */
export const getWarddDevKnobs = ({
    env,
    isDevEnv,
}: GetWarddDevKnobsParams): Result<WarddDevKnobs, string> => {
    if (!isDevEnv) return ok({ wm: 'dev' });

    const wm = parseWm(env.SUITE_WARDD_WM);

    if (wm === undefined) {
        return err('SUITE_WARDD_WM must be dev, none or http://127.0.0.1:<port>');
    }

    if (env.SUITE_WARDD_LOG !== undefined && !path.isAbsolute(env.SUITE_WARDD_LOG)) {
        return err('SUITE_WARDD_LOG must be an absolute path');
    }

    return ok({ wm, logFile: env.SUITE_WARDD_LOG });
};

export type WarddHostDeps = {
    wardStorageRelay: WardStorageRelay;
    hostedPaths: HostedWarddPaths;
    devKnobs: Result<WarddDevKnobs, string>;
    mainThreadEmitter: MainThreadEmitter;
    logger: ILogger;
    /** Rejects with the OS error, `ENOENT` when there is no such file. */
    removeFile: (file: string) => Promise<void>;
    /** Resolves when the file exists; rejects with the OS error, `ENOENT` when there is none. */
    lstat: (file: string) => Promise<unknown>;
    platform: NodeJS.Platform;
};

export type WarddHost = {
    /**
     * Starts wardd unless it runs, and answers with its token. A wardd whose socket file is gone
     * is stopped and started again first.
     */
    ensureStarted: () => Promise<Result<string, string>>;
    /** Stops wardd, if it runs. Calls made meanwhile share one stop. */
    stop: (trigger: WarddStopTrigger) => Promise<void>;
};

type HostedProcess = {
    proxy: ThreadProxy<object>;
    token: string;
    /** The stores main relayed an open for to this process, and no close yet. */
    storeIds: Set<string>;
};

// Waits for `promise`, but no longer than `timeoutMs`; a rejection counts as done.
const waitAtMost = async (promise: Promise<unknown>, timeoutMs: number) => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    await Promise.race([
        promise.catch(() => {}),
        new Promise<void>(resolve => {
            timer = setTimeout(resolve, timeoutMs);
        }),
    ]);
    clearTimeout(timer);
};

export const createWarddHost = (deps: WarddHostDeps): WarddHost => {
    let running: HostedProcess | undefined;
    let starting: Promise<Result<string, string>> | undefined;
    let stopping: Promise<void> | undefined;
    let failureTimes: number[] = [];
    let isFailed = false;
    let hasRemovedEarlierLock = false;

    const getRecentFailureTimes = () => {
        const now = Date.now();

        return failureTimes.filter(time => now - time < FAILURE_WINDOW_MS);
    };

    const recordFailure = () => {
        failureTimes = [...getRecentFailureTimes(), Date.now()];

        if (failureTimes.length >= MAX_FAILURES) {
            isFailed = true;
            deps.logger.warn(LOG_PREFIX, 'restart cap reached');
        }
    };

    // A process that is gone can no longer close its stores, and the page that serves them may
    // live on: main closes them for it.
    const closeStores = (storeIds: Set<string>) =>
        Promise.all(
            [...storeIds].map(storeId => deps.wardStorageRelay.request({ op: 'close', storeId })),
        );

    const createUpcallHandler =
        (storeIds: Set<string>) =>
        (method: string, params: unknown): Promise<unknown> => {
            if (method !== 'wardStorage') {
                return Promise.reject(new Error(`'${method}' is no wardd request`));
            }

            const parsed = wardStorageOp.safeParse(params);

            if (parsed.success && parsed.data.op === 'open') {
                storeIds.add(parsed.data.storeId);
            }

            if (parsed.success && parsed.data.op === 'close') {
                storeIds.delete(parsed.data.storeId);
            }

            return deps.wardStorageRelay.request(params);
        };

    // Suite holds the single-instance lock, and its utility processes end with the main process,
    // so a lock there before this session's first start is left from an earlier session that
    // ended without stopping wardd (a crash, a forced quit, a power loss). wardd honours a lock
    // while a process with its pid runs, and by now that can be any process: every start would
    // fail until it ends.
    const removeEarlierSessionLock = async () => {
        if (hasRemovedEarlierLock) return;

        hasRemovedEarlierLock = true;

        try {
            await deps.removeFile(path.join(deps.hostedPaths.dataDir, WARDD_LOCK_FILE));
            deps.logger.info(LOG_PREFIX, 'removed a lock left by an earlier session');
        } catch (error) {
            if (error?.code !== 'ENOENT') {
                // Not the OS error, which names the path.
                deps.logger.warn(LOG_PREFIX, 'could not remove a lock left by an earlier session');
            }
        }
    };

    // Whether the running wardd's socket file was removed (a cleaner of temporary files, the user
    // tidying the data directory). wardd then listens where no call reaches it, and every WARD
    // call would fail until it exits. A named pipe has no file anyone can remove.
    const isSocketGone = async () => {
        if (deps.platform === 'win32') return false;

        try {
            await deps.lstat(deps.hostedPaths.socketPath);

            return false;
        } catch (error) {
            return error?.code === 'ENOENT';
        }
    };

    // Not after `dispose()`, which drops this listener first: only an exit nobody asked for.
    const onExit = (exited: HostedProcess) => {
        if (running !== exited) return;

        running = undefined;
        deps.logger.warn(LOG_PREFIX, 'exited');
        recordFailure();
        closeStores(exited.storeIds);
    };

    // Waits only for `earlierStop`, the stop in progress when the call began: a stop asked for
    // later waits for this start.
    const start = async (
        earlierStop: Promise<void> | undefined,
    ): Promise<Result<string, string>> => {
        await earlierStop;

        if (isFailed) return err(STOPPED_AFTER_FAILURES);
        if (!deps.wardStorageRelay.isReady()) return err(NOT_READY);

        if (!deps.devKnobs.success) {
            deps.logger.warn(LOG_PREFIX, deps.devKnobs.error);

            return err('wardd could not start');
        }

        const recentFailures = getRecentFailureTimes().length;

        if (recentFailures > 0) {
            deps.logger.info(LOG_PREFIX, `restart ${recentFailures} of ${MAX_FAILURES}`);
        }

        deps.logger.info(LOG_PREFIX, 'start requested');
        await removeEarlierSessionLock();

        const startedAt = Date.now();
        const storeIds = new Set<string>();
        const hosted: HostedProcess = {
            proxy: new ThreadProxy({ name: 'wardd', onUpcall: createUpcallHandler(storeIds) }),
            token: randomBytes(32).toString('hex'),
            storeIds,
        };
        const threadParams: WarddThreadParams = {
            ...deps.hostedPaths,
            ...deps.devKnobs.payload,
            token: hosted.token,
        };

        hosted.proxy.watch('exited', () => onExit(hosted));

        try {
            await hosted.proxy.run(threadParams);
        } catch {
            // Not the thread's message, which can name paths in the user's home.
            deps.logger.warn(LOG_PREFIX, 'could not start');
            recordFailure();

            return err('wardd could not start');
        }

        hosted.proxy.subscribe('interceptor', (event: InterceptedEvent) =>
            deps.mainThreadEmitter.emit('module/request-interceptor', event),
        );
        running = hosted;
        deps.logger.info(
            LOG_PREFIX,
            `listening after ${Date.now() - startedAt} ms (pid ${hosted.proxy.pid})`,
        );

        return ok(hosted.token);
    };

    const stopProcess = async (stopped: HostedProcess, trigger: WarddStopTrigger) => {
        deps.logger.info(LOG_PREFIX, `stop (${trigger})`);

        const stopStartedAt = Date.now();

        await waitAtMost(stopped.proxy.request('stop', [trigger]), THREAD_STOP_TIMEOUT_MS);
        // A new wardd refuses to start while the old one's process still holds the lock.
        await stopped.proxy.disposeAndWait(EXIT_TIMEOUT_MS);
        await closeStores(stopped.storeIds);
        deps.logger.info(LOG_PREFIX, `stopped after ${Date.now() - stopStartedAt} ms`);
    };

    // The token of the running wardd, once its socket is still there; otherwise a new wardd.
    const ensureRunning = async (): Promise<Result<string, string>> => {
        // A stop asked for during the check waits for this call, which is `starting`: were the
        // restart to wait for that stop in turn, neither would ever end.
        const earlierStop = stopping;
        const current = running;

        if (!current || earlierStop) return start(earlierStop);

        const isGone = await isSocketGone();

        // It exited on its own meanwhile.
        if (running !== current) return start(earlierStop);

        if (!isGone) return ok(current.token);

        deps.logger.warn(LOG_PREFIX, 'socket gone');
        running = undefined;
        // Counted as an exit nobody asked for: wardd stopped serving on its own, and something
        // that keeps removing the socket must not have every WARD call restart it.
        recordFailure();
        await stopProcess(current, 'socket-gone');

        return start(earlierStop);
    };

    // Every call goes through one check at a time, so calls that find the socket gone at once
    // share one restart, and a stop waits for the check as for a start.
    const ensureStarted: WarddHost['ensureStarted'] = () => {
        if (isFailed) return Promise.resolve(err(STOPPED_AFTER_FAILURES));
        if (!deps.wardStorageRelay.isReady()) return Promise.resolve(err(NOT_READY));

        starting ??= ensureRunning().finally(() => {
            starting = undefined;
        });

        return starting;
    };

    const stop: WarddHost['stop'] = trigger => {
        // A start that waits for the stop in progress would outlive it, so a stop asked for
        // meanwhile comes after both rather than joining it.
        if (stopping && !starting) return stopping;

        const previousStop = stopping;
        // Only a start asked for before this stop: a later one waits for this stop itself.
        const previousStart = starting;
        const currentStop: Promise<void> = (async () => {
            await previousStop;
            await previousStart;

            const stopped = running;
            running = undefined;

            if (stopped) {
                await stopProcess(stopped, trigger);
            }
        })().finally(() => {
            if (stopping === currentStop) {
                stopping = undefined;
            }
        });

        stopping = currentStop;

        return currentStop;
    };

    return { ensureStarted, stop };
};
