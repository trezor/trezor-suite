import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';

// A deep import: the wardd binding is not public API yet, and the barrel takes no code exports
// (#27376).
import { defaultWarddSocket } from '@trezor/connect-core/src/ward/warddClient';
import { type Result, err, ok } from '@trezor/type-utils';

/** The names trezor-firmware's `tools/ward_stack.py` exports for a wardd it starts. */
export type LocalWarddEnv = {
    /** wardd's socket: an absolute path, or `\\.\pipe\<name>` on Windows. */
    WARDD_SOCKET?: string;
    /** wardd's token file, when wardd keeps it outside `~/.trezor-ward`. */
    WARD_TOKEN_FILE?: string;
};

export type LocalWarddParams = {
    env: LocalWarddEnv;
    homeDir: string;
    platform: NodeJS.Platform;
    defaultSocket: string;
    readFile: (file: string) => Promise<string>;
};

export type LocalWardd = {
    socket: string;
    getToken: () => Promise<Result<string, string>>;
};

// A UNC path (`\\host\pipe\name`) reaches a pipe on another computer, so only a local pipe is taken.
const LOCAL_PIPE = /^\\\\\.\\pipe\\[^\\]+$/;

export type ResolveLocalWarddSocketParams = Pick<
    LocalWarddParams,
    'env' | 'platform' | 'defaultSocket'
>;

export const resolveLocalWarddSocket = ({
    env,
    platform,
    defaultSocket,
}: ResolveLocalWarddSocketParams): Result<string, string> => {
    const socket = env.WARDD_SOCKET;

    if (socket === undefined) return ok(defaultSocket);

    if (platform === 'win32') {
        return LOCAL_PIPE.test(socket)
            ? ok(socket)
            : err('WARDD_SOCKET must be a local named pipe, \\\\.\\pipe\\<name>');
    }

    return path.posix.isAbsolute(socket)
        ? ok(socket)
        : err('WARDD_SOCKET must be an absolute path');
};

/**
 * The socket main's Connect talks to. A refused WARDD_SOCKET falls back to the default, so a
 * caller's socket is still overwritten while `getToken` keeps wardd off.
 */
export const getLocalWarddSocket = (params: ResolveLocalWarddSocketParams) => {
    const resolved = resolveLocalWarddSocket(params);

    return resolved.success ? resolved.payload : params.defaultSocket;
};

const readLocalWarddToken = async ({
    env,
    homeDir,
    readFile,
}: LocalWarddParams): Promise<Result<string, string>> => {
    const tokenFile = env.WARD_TOKEN_FILE ?? path.join(homeDir, '.trezor-ward', 'token');

    try {
        const token = (await readFile(tokenFile)).trim();

        return token ? ok(token) : err('wardd token is empty');
    } catch (error) {
        // These messages are logged, so they name neither the path nor the OS error.
        return err(
            error?.code === 'ENOENT'
                ? 'wardd is not set up on this computer'
                : 'wardd token could not be read',
        );
    }
};

/**
 * The wardd on this computer, for Suite's own WARD calls to the main-process Connect. The token
 * stays in the main process: the renderer sends an empty one and it is filled in here. It is read
 * on every call, so a wardd started or re-paired after Suite is picked up.
 */
export const createLocalWardd = (params: LocalWarddParams): LocalWardd => ({
    socket: getLocalWarddSocket(params),
    getToken: () => {
        const resolved = resolveLocalWarddSocket(params);
        if (!resolved.success) return Promise.resolve(resolved);

        return readLocalWarddToken(params);
    },
});

export const getProcessLocalWarddParams = (): LocalWarddParams => ({
    env: {
        WARDD_SOCKET: process.env.WARDD_SOCKET,
        WARD_TOKEN_FILE: process.env.WARD_TOKEN_FILE,
    },
    homeDir: os.homedir(),
    platform: process.platform,
    defaultSocket: defaultWarddSocket(),
    readFile: file => fs.readFile(file, 'utf8'),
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
 * Puts the local wardd's socket and token into the first param of a WARD call. The socket is
 * always main's, so Connect never opens one the caller chose. Without a token the caller's empty
 * one stays, so wardd refuses the call and the method reports or fails open as it would for any
 * wardd refusal.
 */
export const fillLocalWarddConnection = async ({
    localWardd,
    method,
    param,
}: FillLocalWarddConnectionParams): Promise<Result<void, string>> => {
    const target = getWarddConnectionTarget(method, param);
    if (!target) return ok();

    target.socket = localWardd.socket;

    const token = await localWardd.getToken();
    if (!token.success) return token;

    target.token = token.payload;

    return ok();
};
