import path from 'path';

// eslint-disable-next-line @typescript-eslint/no-restricted-imports -- the wardd binding is not public API yet: the barrel takes no code exports (#27376)
import { WARDD_DEFAULT_URL } from '@trezor/connect/src/ward/warddClient';
import type { Result } from '@trezor/type-utils';

type LocalWarddEnv = {
    /** wardd's address, `ws://127.0.0.1:<port>`. */
    WARDD_URL?: string;
    /** wardd's token file, when wardd keeps its data outside `~/.trezor-ward`. */
    WARD_TOKEN_FILE?: string;
    /** Older name of `WARDD_URL`: the port only. */
    WARDD_PORT?: string;
    /** Older name of `WARD_TOKEN_FILE`. */
    WARDD_TOKEN_FILE?: string;
};

export type LocalWarddConnection = { url: string; token: string };

export type LocalWardd = {
    getConnection: () => Promise<Result<LocalWarddConnection, string>>;
};

export type CreateLocalWarddParams = {
    env: LocalWarddEnv;
    homeDir: string;
    readFile: (file: string) => Promise<string>;
};

// The token goes wherever the URL points, so only this computer's loopback is accepted.
const LOOPBACK_WARDD_URL = /^ws:\/\/127\.0\.0\.1:\d{1,5}$/;
const WARDD_PORT = /^\d{1,5}$/;

const getLocalWarddUrl = (env: LocalWarddEnv): Result<string, string> => {
    if (env.WARDD_URL !== undefined) {
        return LOOPBACK_WARDD_URL.test(env.WARDD_URL)
            ? { success: true, payload: env.WARDD_URL }
            : { success: false, error: 'WARDD_URL must be ws://127.0.0.1:<port>' };
    }

    if (env.WARDD_PORT !== undefined) {
        return WARDD_PORT.test(env.WARDD_PORT)
            ? { success: true, payload: `ws://127.0.0.1:${env.WARDD_PORT}` }
            : { success: false, error: 'WARDD_PORT must be a port number' };
    }

    return { success: true, payload: WARDD_DEFAULT_URL };
};

const readLocalWarddToken = async ({
    env,
    homeDir,
    readFile,
}: CreateLocalWarddParams): Promise<Result<string, string>> => {
    const tokenFile =
        env.WARD_TOKEN_FILE ?? env.WARDD_TOKEN_FILE ?? path.join(homeDir, '.trezor-ward', 'token');

    try {
        const token = (await readFile(tokenFile)).trim();

        return token
            ? { success: true, payload: token }
            : { success: false, error: 'wardd token is empty' };
    } catch (error) {
        // The message is logged, so it names neither the path nor the OS error.
        return {
            success: false,
            error:
                error?.code === 'ENOENT'
                    ? 'wardd is not set up on this computer'
                    : 'wardd token could not be read',
        };
    }
};

/**
 * The wardd on this computer, for Suite's own WARD calls to the main-process Connect. The token
 * stays in the main process: the renderer sends an empty one and it is filled in here. It is read
 * on every call, so a wardd started or re-paired after Suite is picked up.
 */
export const createLocalWardd = (params: CreateLocalWarddParams): LocalWardd => ({
    getConnection: async () => {
        const url = getLocalWarddUrl(params.env);
        if (!url.success) return url;

        const token = await readLocalWarddToken(params);
        if (!token.success) return token;

        return { success: true, payload: { url: url.payload, token: token.payload } };
    },
});

const WARDD_SESSION_METHODS: readonly string[] = [
    'signTransaction',
    'wardDisplayAddress',
    'wardDeleteEntry',
];

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

// `wardRelay` takes the connection at the top level. The methods that take a `WarddSession` get it
// only when the caller asked for a session, so a call without one never talks to wardd. A host
// app's call through the popup starts with an info request, which never needs wardd.
const getWarddConnectionTarget = (method: string, param: unknown) => {
    if (!isPlainObject(param) || param.__info) return undefined;
    if (method === 'wardRelay') return param;
    if (WARDD_SESSION_METHODS.includes(method) && isPlainObject(param.wardd)) return param.wardd;

    return undefined;
};

export type FillLocalWarddConnectionParams = {
    localWardd: LocalWardd;
    method: string;
    param: unknown;
};

/**
 * Puts the local wardd's url and token into the first param of a WARD call. Without a
 * token the param is left as sent, so wardd refuses the call and the method reports or fails
 * open as it would for any wardd refusal.
 */
export const fillLocalWarddConnection = async ({
    localWardd,
    method,
    param,
}: FillLocalWarddConnectionParams): Promise<Result<void, string>> => {
    const target = getWarddConnectionTarget(method, param);
    if (!target) return { success: true, payload: undefined };

    const connection = await localWardd.getConnection();
    if (!connection.success) return connection;

    target.url = connection.payload.url;
    target.token = connection.payload.token;

    return { success: true, payload: undefined };
};
