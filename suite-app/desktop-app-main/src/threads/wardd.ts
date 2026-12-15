/**
 * Suite's own wardd. It serves main's Connect on a local socket and keeps each wallet's store in
 * the renderer, through the main process. Nothing here opens a database or the network, apart
 * from a development WM over HTTP.
 */
import { EventEmitter } from 'events';
import { appendFileSync } from 'fs';

import { createInterceptor } from '@trezor/request-manager';
import { HttpWm } from '@trezor/ward-core';
import {
    Wardd,
    type WarddOptions,
    httpFetch,
    lockDataDir,
    prepareDataDir,
    startServer,
} from '@trezor/wardd';

import { createThread } from '../libs/thread';
import {
    createOpenRendererWardStore,
    requestWardStorageFromMain,
} from '../libs/wardd-renderer-store';
import type {
    WarddStopTrigger,
    WarddThreadParams,
    WarddThreadWm,
} from '../libs/wardd-thread-params';

type StopWardd = (trigger: WarddStopTrigger) => Promise<void>;

// An emitter, because `createThread` subscribes main to the interceptor's events on it.
class WarddThread extends EventEmitter {
    private stopWardd: StopWardd = () => Promise.resolve();

    setStop(stopWardd: StopWardd) {
        this.stopWardd = stopWardd;
    }

    stop(trigger: WarddStopTrigger) {
        return this.stopWardd(trigger);
    }
}

const getWmOptions = (wm: WarddThreadWm): Pick<WarddOptions, 'wm' | 'withoutWm'> => {
    if (wm === 'dev') return {};
    if (wm === 'none') return { withoutWm: true };

    return { wm: new HttpWm(wm.url, httpFetch) };
};

const describeWm = (wm: WarddThreadWm) => (typeof wm === 'string' ? wm : wm.url);

// The line format of wardd's CLI. A line that cannot be written is dropped rather than ending
// wardd: this is the log, so there is nowhere to report it.
const createLogFileWriter = (logFile: string) => (line: string) => {
    try {
        appendFileSync(logFile, `${new Date().toISOString()} ${line}\n`, { mode: 0o600 });
    } catch {
        // Dropped, see above.
    }
};

const init = async (params: WarddThreadParams) => {
    const thread = new WarddThread();
    const log = params.logFile ? createLogFileWriter(params.logFile) : undefined;
    // wardd checks for a stale socket by connecting to it.
    const whitelistedDomains = [
        params.socketPath,
        ...(typeof params.wm === 'object' ? [new URL(params.wm.url).hostname] : []),
    ];

    createInterceptor({
        handler: event => {
            // Main logs a request's details, which here are the socket path in the user's home.
            if (event.type !== 'INTERCEPTED_REQUEST') {
                thread.emit('interceptor', event);
            }
        },
        getTorSettings: () => ({ running: false }),
        getWhitelistedDomains: () => whitelistedDomains,
    });

    let unlock: (() => Promise<void>) | undefined;

    try {
        await prepareDataDir(params.dataDir);

        if (params.socketDir !== undefined) {
            await prepareDataDir(params.socketDir);
        }

        unlock = await lockDataDir(params.dataDir);

        const wardd = await Wardd.create({
            dataDir: params.dataDir,
            ...getWmOptions(params.wm),
            log,
            openBackend: createOpenRendererWardStore({
                requestWardStorage: requestWardStorageFromMain,
                log,
            }),
        });
        const server = await startServer({
            wardd,
            token: params.token,
            socketPath: params.socketPath,
            log,
        });
        const unlockDataDir = unlock;

        log?.(
            `wardd listening on ${server.socketPath} (data: ${params.dataDir}, storage: renderer, ` +
                `WM: ${describeWm(params.wm)})`,
        );

        // In the order wardd's CLI stops.
        thread.setStop(async trigger => {
            log?.(`wardd stopping (${trigger})`);
            await server.close();
            await wardd.close();
            await unlockDataDir();
            log?.('wardd stopped');
        });

        return thread;
    } catch (error) {
        await unlock?.();
        // To this process's own output only: the error names paths in the user's home. Main
        // logs only the fixed message below.
        console.error(error);

        throw new Error('wardd could not start', { cause: error });
    }
};

createThread(init);
