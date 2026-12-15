import { createHash, randomBytes } from 'crypto';
import { app } from 'electron';
import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';

import { isCodesignBuild } from '@trezor/env-utils';
import { type Result, err, exhaustive, ok } from '@trezor/type-utils';

/** The names trezor-firmware's `tools/ward_stack.py` exports for a wardd it starts. */
export type LocalWarddEnv = {
    /** wardd's socket: an absolute path, or `\\.\pipe\<name>` on Windows. */
    WARDD_SOCKET?: string;
    /** wardd's token file, when wardd keeps it outside `~/.trezor-ward`. */
    WARD_TOKEN_FILE?: string;
};

/** Where the wardd Suite runs itself keeps its files and listens. */
export type HostedWarddPaths = {
    /** The development WM's state and the lock: no store and no token. */
    dataDir: string;
    /** The socket's own directory, when the socket path does not fit inside `dataDir`. */
    socketDir?: string;
    socketPath: string;
};

export type LocalWarddParams = {
    env: LocalWarddEnv;
    homeDir: string;
    platform: NodeJS.Platform;
    isCodesignBuild: boolean;
    hostedPaths: HostedWarddPaths;
    readFile: (file: string) => Promise<string>;
};

/**
 * - `external`: the wardd WARDD_SOCKET names, which Suite does not run (development, tools).
 * - `hosted`: the wardd Suite runs itself, in every build but a codesigned one.
 * - `off`: a codesigned build runs none of its own and talks to none it did not start.
 */
export type LocalWarddMode = 'external' | 'hosted' | 'off';

export type LocalWardd = {
    socket: string;
    getToken: () => Promise<Result<string, string>>;
};

export type ResolveHostedWarddPathsParams = {
    userDataDir: string;
    platform: NodeJS.Platform;
    /** `XDG_RUNTIME_DIR`, which only Linux uses. */
    runtimeDir?: string;
    tmpDir: string;
};

// A unix socket path of 105 bytes fails to listen on macOS, 104 works; one byte is kept spare.
const MAX_SOCKET_PATH_BYTES = 103;

/**
 * Each install and flavour has its own data directory, socket and pipe, named after its user
 * data directory, so it never shares them with another Suite or with a wardd the user runs.
 */
export const resolveHostedWarddPaths = ({
    userDataDir,
    platform,
    runtimeDir,
    tmpDir,
}: ResolveHostedWarddPathsParams): HostedWarddPaths => {
    const installId = createHash('sha256').update(userDataDir).digest('hex').slice(0, 16);
    const name = `trezor-suite-wardd-${installId}`;

    if (platform === 'win32') {
        return {
            dataDir: path.win32.join(userDataDir, 'wardd'),
            socketPath: `\\\\.\\pipe\\${name}`,
        };
    }

    const dataDir = path.posix.join(userDataDir, 'wardd');
    const socketPath = path.posix.join(dataDir, 'wardd.sock');

    if (Buffer.byteLength(socketPath) <= MAX_SOCKET_PATH_BYTES) {
        return { dataDir, socketPath };
    }

    const socketDir = path.posix.join(
        platform === 'linux' && runtimeDir ? runtimeDir : tmpDir,
        name,
    );

    return { dataDir, socketDir, socketPath: path.posix.join(socketDir, 'wardd.sock') };
};

export type GetLocalWarddModeParams = Pick<LocalWarddParams, 'env' | 'isCodesignBuild'>;

export const getLocalWarddMode = (params: GetLocalWarddModeParams): LocalWarddMode => {
    if (params.env.WARDD_SOCKET !== undefined) return 'external';

    return params.isCodesignBuild ? 'off' : 'hosted';
};

// A UNC path (`\\host\pipe\name`) reaches a pipe on another computer, so only a local pipe is taken.
const LOCAL_PIPE = /^\\\\\.\\pipe\\[^\\]+$/;

export type ResolveLocalWarddSocketParams = {
    env: LocalWarddEnv;
    platform: NodeJS.Platform;
    defaultSocket: string;
};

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

const getResolveLocalWarddSocketParams = (
    params: LocalWarddParams,
): ResolveLocalWarddSocketParams => ({
    env: params.env,
    platform: params.platform,
    defaultSocket: params.hostedPaths.socketPath,
});

/**
 * The socket main's Connect talks to. A refused WARDD_SOCKET falls back to Suite's own socket, so
 * a caller's socket is still overwritten while `getToken` keeps wardd off.
 */
export const getLocalWarddSocket = (params: LocalWarddParams) => {
    const resolved = resolveLocalWarddSocket(getResolveLocalWarddSocketParams(params));

    return resolved.success ? resolved.payload : params.hostedPaths.socketPath;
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

export type CreateLocalWarddParams = LocalWarddParams & {
    /** Starts Suite's own wardd when it does not run, and answers with its token. */
    ensureHostedWardd: () => Promise<Result<string, string>>;
};

/**
 * The wardd for Suite's own WARD calls to the main-process Connect. The token stays in the main
 * process: the renderer sends an empty one and it is filled in here. An external wardd's token is
 * read on every call, so a wardd started or re-paired after Suite is picked up.
 */
export const createLocalWardd = (params: CreateLocalWarddParams): LocalWardd => ({
    socket: getLocalWarddSocket(params),
    getToken: () => {
        const mode = getLocalWarddMode(params);

        switch (mode) {
            case 'external': {
                const resolved = resolveLocalWarddSocket(getResolveLocalWarddSocketParams(params));
                if (!resolved.success) return Promise.resolve(resolved);

                return readLocalWarddToken(params);
            }
            case 'hosted':
                return params.ensureHostedWardd();
            case 'off':
                return Promise.resolve(err('a codesigned build runs no wardd; set WARDD_SOCKET'));
            default:
                return exhaustive(mode);
        }
    },
});

export const getProcessLocalWarddParams = (): LocalWarddParams => ({
    env: {
        WARDD_SOCKET: process.env.WARDD_SOCKET,
        WARD_TOKEN_FILE: process.env.WARD_TOKEN_FILE,
    },
    homeDir: os.homedir(),
    platform: process.platform,
    isCodesignBuild: isCodesignBuild(),
    // The user data directory is final here: every caller runs after `initUserData`.
    hostedPaths: resolveHostedWarddPaths({
        userDataDir: app.getPath('userData'),
        platform: process.platform,
        runtimeDir: process.env.XDG_RUNTIME_DIR,
        tmpDir: os.tmpdir(),
    }),
    readFile: file => fs.readFile(file, 'utf8'),
});

const WARD_RELAY_METHODS: readonly string[] = [
    'wardRelaySync',
    'wardRelayFlush',
    'wardRelayCatchUp',
    'wardRelayStatus',
];

const WARDD_SESSION_METHODS: readonly string[] = [
    'signTransaction',
    'wardDisplayAddress',
    'wardDeleteEntry',
];

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

// The `wardRelay*` methods take the connection at the top level. The methods that take a
// `WarddSession` get it only when the caller asked for a session, so a call without one never talks
// to wardd.
const getWarddConnectionTarget = (method: string, param: unknown) => {
    if (!isPlainObject(param)) return undefined;
    if (WARD_RELAY_METHODS.includes(method)) return param;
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
 * always main's, so Connect never opens one the caller chose. Without a token the call gets a
 * random one, so wardd refuses it and the method reports or fails open as it would for any wardd
 * refusal.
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

    // Never the caller's empty token: wardd proves itself first with an HMAC keyed by the token,
    // which under an empty key any process listening on the socket can compute, and Connect
    // would then send it the WARD owner secret. A random token is one no listener knows.
    target.token = token.success ? token.payload : randomBytes(32).toString('hex');

    return token.success ? ok() : token;
};
