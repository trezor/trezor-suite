import { type UtilityProcess, utilityProcess } from 'electron';
import { EventEmitter } from 'events';
import path from 'path';

import { type Deferred, createDeferred, promiseAllSequence } from '@trezor/utils';

import {
    type ThreadRequestType,
    type ThreadUpcall,
    type ThreadUpcallReply,
    isValidThreadEvent,
    isValidThreadResponse,
    isValidThreadUpcall,
} from './thread';

const THREADS_DIR_PATH = path.join(__dirname, 'threads');

type ThreadProxySettings = {
    name: string;
    keepAlive?: boolean;
    /** Answers the utility process's `requestMain`; a rejection is sent back as its message. */
    onUpcall?: (method: string, params: unknown) => Promise<unknown>;
};

type LifecycleEvent = 'started' | 'exited' | 'disposed';

/**
 * Proxy class for communicating with proxied objects in Electron's utility processes
 * from the Electron's main process. Should be instantiated only in main process.
 */
export class ThreadProxy<_Target extends object> {
    private readonly settings;
    private readonly subscriptions;
    private readonly lifecycle;
    private utility: UtilityProcess | undefined;

    get running() {
        return !!this.utility;
    }

    /** The process's id while it runs. */
    get pid() {
        return this.utility?.pid;
    }

    /**
     * @param settings.name file name (without extension) of the corresponding file in `desktop-app-main/src/threads`
     * @param settings.keepAlive if true, tries to respawn the process immediately when it unexpectedly exits
     */
    constructor(settings: ThreadProxySettings) {
        this.settings = Object.freeze(settings);
        this.subscriptions = new EventEmitter();
        this.lifecycle = new EventEmitter();
    }

    /**
     * If not running already, tries to instantiate the proxied object (from file defined in `settings.name`)
     * with given `params` as a utility process.
     *
     * If `settings.keepAlive` is set, recalls itself immediately when
     * the process exited, until `dispose()` is called from outside.
     *
     * @returns `true` if process was spawned successfully, throws otherwise
     */
    async run(params: any): Promise<true> {
        if (this.utility) throw new Error('Process already running');
        const utilityPath = path.join(THREADS_DIR_PATH, `${this.settings.name}.js`);
        const utility = utilityProcess.fork(utilityPath);
        await new Promise<void>((resolve, reject) => {
            utility.once('spawn', resolve);
            utility.once('exit', reject);
        });
        utility.once('exit', this.onExit.bind(this));
        utility.on('message', message => this.onMessage(message, utility));
        // Process is considered running as long as `this.utility` is set, so `exit` event
        // should always trigger `clean()` which will unset it
        this.utility = utility;
        try {
            await this.sendMessage('init', params);
            await promiseAllSequence(
                // Resubscribe to formerly subscribed events (in case of reviving the process because of `keepAlive`)
                this.subscriptions
                    .eventNames()
                    .map(event => () => this.sendMessage('subscribe', { event })),
            );
            if (this.settings.keepAlive) {
                // In case of `keepAlive`, replace the clean alone with clean + rerun as an exit handler
                utility.removeAllListeners('exit');
                utility.once('exit', () => {
                    this.onExit();

                    return this.run(params);
                });
            }
            this.lifecycle.emit('started');

            return true;
        } catch (e) {
            // No need to unset `this.utility` because kill will trigger `onExit()`
            utility.kill();
            throw e;
        }
    }

    watch(event: LifecycleEvent, listener: () => void) {
        this.lifecycle.on(event, listener);
    }

    /** Removes all the listeners and kills the process (ignoring possible `keepAlive`) */
    dispose() {
        this.lifecycle.emit('disposed');
        this.lifecycle.removeAllListeners();
        this.subscriptions.removeAllListeners();
        const { utility } = this;
        utility?.removeAllListeners();
        this.onExit();

        return utility?.kill() ?? false;
    }

    /**
     * `dispose()`, then waits up to `timeoutMs` for the process to exit, for a caller that must
     * not start another process while this one still holds something, such as a lock file.
     */
    async disposeAndWait(timeoutMs: number) {
        const { utility } = this;
        this.dispose();

        // `pid` is undefined once the process has exited.
        if (utility?.pid === undefined) return;

        await new Promise<void>(resolve => {
            const timer = setTimeout(resolve, timeoutMs);

            // Listening only now, because `dispose()` removes every listener of the process.
            utility.once('exit', () => {
                clearTimeout(timer);
                resolve();
            });
        });
    }

    /** Call `method` on proxied object with given `params` and return its return value */
    request(method: string, params: any[]) {
        return this.sendMessage('call', { method, params });
    }

    /** Subscribe the `listener` to proxied object's `event` */
    subscribe(event: string, listener: (...args: any[]) => void) {
        this.subscriptions.on(event, listener);
        this.sendMessage('subscribe', { event });
    }

    /**  Unsubscribe all listeners from proxied object's `event` */
    unsubscribe(event?: string) {
        this.subscriptions.removeAllListeners(event);
        this.sendMessage('unsubscribe', { event });
    }

    private messageId = 0;
    private readonly promises = new Map<number, Deferred<any>>();

    private sendMessage(type: ThreadRequestType, payload?: any) {
        if (!this.utility) throw new Error('Process not running');
        const id = this.messageId++;
        const dfd = createDeferred<any, number>(id);
        this.promises.set(id, dfd);
        this.utility.postMessage({ id, type, payload });

        return dfd.promise;
    }

    private onMessage(message: any, utility: UtilityProcess) {
        if (isValidThreadUpcall(message)) {
            this.answerUpcall(message, utility);
        } else if (isValidThreadResponse(message)) {
            const promise = this.promises.get(message.id);
            if (promise) {
                this.promises.delete(message.id);
                if (message.success) {
                    promise.resolve(message.payload);
                } else {
                    promise.reject(new Error(message.error));
                }
            }
        } else if (isValidThreadEvent(message)) {
            this.subscriptions.emit(message.event, message.payload);
        }
    }

    private async answerUpcall(upcall: ThreadUpcall, utility: UtilityProcess) {
        const reply = await this.getUpcallReply(upcall);

        // A process that exited or was replaced meanwhile gets no answer, so a respawned
        // process never receives the reply to its predecessor's upcall.
        if (this.utility !== utility) return;

        utility.postMessage(reply);
    }

    private async getUpcallReply({
        upcall,
        method,
        params,
    }: ThreadUpcall): Promise<ThreadUpcallReply> {
        const { onUpcall } = this.settings;

        if (!onUpcall) {
            return { upcallReply: upcall, success: false, error: `'${method}' has no handler` };
        }

        try {
            return { upcallReply: upcall, success: true, payload: await onUpcall(method, params) };
        } catch (e) {
            return { upcallReply: upcall, success: false, error: e.message };
        }
    }

    private onExit() {
        this.promises.forEach(({ reject }) =>
            reject(new Error(`Process '${this.settings.name}' exited`)),
        );
        this.promises.clear();
        this.utility = undefined;
        this.lifecycle.emit('exited');
    }
}
