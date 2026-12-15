import type { EventEmitter } from 'events';

export type ThreadRequestType = 'init' | 'call' | 'subscribe' | 'unsubscribe';

export type ThreadRequest = {
    id: number;
    type: ThreadRequestType;
    payload: any;
};

export type ThreadResponse =
    | {
          id: number;
          success: true;
          payload: any;
      }
    | {
          id: number;
          success: false;
          error: string;
      };

export type ThreadEvent = {
    event: string;
    payload?: any;
};

/** A request from the utility process to the main process, answered by `ThreadUpcallReply`. */
export type ThreadUpcall = {
    upcall: number;
    method: string;
    params: unknown;
};

export type ThreadUpcallReply =
    | {
          upcallReply: number;
          success: true;
          payload: unknown;
      }
    | {
          upcallReply: number;
          success: false;
          error: string;
      };

const isEventEmitter = (obj: any): obj is EventEmitter =>
    'on' in obj && 'removeAllListeners' in obj && 'listenerCount' in obj;

const isValidThreadRequest = (req: any): req is ThreadRequest =>
    typeof req === 'object' && typeof req?.id === 'number' && typeof req.type === 'string';

export const isValidThreadResponse = (res: any): res is ThreadResponse =>
    typeof res === 'object' &&
    typeof res?.id === 'number' &&
    (res.success || typeof res.error === 'string');

export const isValidThreadEvent = (ev: any): ev is ThreadEvent =>
    typeof ev === 'object' && typeof ev?.event === 'string';

export const isValidThreadUpcall = (message: any): message is ThreadUpcall =>
    typeof message === 'object' &&
    typeof message?.upcall === 'number' &&
    typeof message.method === 'string';

const isValidThreadUpcallReply = (message: any): message is ThreadUpcallReply =>
    typeof message === 'object' &&
    typeof message?.upcallReply === 'number' &&
    typeof message.success === 'boolean';

const respond = (id: number, payload: any = undefined) =>
    process.parentPort.postMessage({ id, payload, success: true });

const fail = (id: number, error: string) =>
    process.parentPort.postMessage({ id, error, success: false });

const fire = (event: string, payload: any) => process.parentPort.postMessage({ event, payload });

type PendingUpcall = {
    resolve: (payload: unknown) => void;
    reject: (error: Error) => void;
    timer: ReturnType<typeof setTimeout>;
};

const pendingUpcalls = new Map<number, PendingUpcall>();
let nextUpcallId = 0;
let isListeningForUpcallReplies = false;

// A listener of its own rather than a branch in `createThread`'s, which ignores every message
// that is not a `ThreadRequest`, so neither has to know about the other's messages.
const listenForUpcallReplies = () => {
    if (isListeningForUpcallReplies) return;

    isListeningForUpcallReplies = true;
    process.parentPort.on('message', ({ data }) => {
        if (!isValidThreadUpcallReply(data)) return;

        const pending = pendingUpcalls.get(data.upcallReply);

        // The upcall already timed out.
        if (!pending) return;

        pendingUpcalls.delete(data.upcallReply);
        clearTimeout(pending.timer);

        if (data.success) {
            pending.resolve(data.payload);
        } else {
            pending.reject(new Error(data.error));
        }
    });
};

export type RequestMainParams = {
    method: string;
    params: unknown;
    /** A backstop for a main process that never answers; main bounds its own work. */
    timeoutMs: number;
};

/**
 * Utility process helper. Use only in a file inside `desktop-app-main/src/threads`.
 *
 * Asks the main process's `ThreadProxy` `onUpcall` handler and resolves with its answer. Rejects
 * when main answers with an error, and when no answer comes within `timeoutMs`; a later answer
 * is then dropped.
 */
export const requestMain = ({ method, params, timeoutMs }: RequestMainParams): Promise<unknown> => {
    listenForUpcallReplies();

    const upcall = nextUpcallId++;

    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            pendingUpcalls.delete(upcall);
            reject(new Error(`'${method}' got no answer from the main process in ${timeoutMs} ms`));
        }, timeoutMs);

        pendingUpcalls.set(upcall, { resolve, reject, timer });
        process.parentPort.postMessage({ upcall, method, params } satisfies ThreadUpcall);
    });
};

/**
 * Utility process helper. Use only in a file inside `desktop-app-main/src/threads`.
 *
 * Creates event-emitter-like object in Electron's utility process and allows
 * to communicate with it by `call`, `subscribe` and `unsubscribe` messages.
 *
 * @param init 'Constructor' function which will create the object from parameters
 * received with `init` message
 */
export const createThread = <P, T extends NonNullable<object>>(
    init: (params: P) => T | Promise<T>,
) => {
    let obj: T;

    process.parentPort.on('message', async ({ data }) => {
        if (!isValidThreadRequest(data)) return;
        try {
            switch (data.type) {
                case 'init':
                    obj = await init(data.payload);

                    return respond(data.id);
                case 'call': {
                    const { method, params } = data.payload;
                    if (!(method in obj)) {
                        return fail(data.id, `'${method}' missing in object`);
                    }

                    const result = await (obj as any)[method](...params);

                    return respond(data.id, result);
                }
                case 'subscribe': {
                    if (!isEventEmitter(obj)) {
                        return fail(data.id, 'Object is not an event emitter');
                    }

                    const { event } = data.payload;
                    if (!obj.listenerCount(event)) {
                        obj.on(event, payload => fire(event, payload));
                    }

                    return respond(data.id);
                }
                case 'unsubscribe': {
                    if (!isEventEmitter(obj)) {
                        return fail(data.id, 'Object is not an event emitter');
                    }

                    const { event } = data.payload;
                    obj.removeAllListeners(event);

                    return respond(data.id);
                }
                default:
                    break;
            }
        } catch (e) {
            return fail(data.id, e.message);
        }
    });
};
