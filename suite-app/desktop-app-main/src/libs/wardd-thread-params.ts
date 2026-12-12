/**
 * What the main process tells the wardd it runs in a utility process (`threads/wardd.ts`). The
 * types live here because main never imports a thread file, which webpack makes an entry.
 */

/** The in-process development WM, no WM (firmware built `--ward-without-wm`), or a WM over HTTP. */
export type WarddThreadWm = 'dev' | 'none' | { url: string };

export type WarddThreadParams = {
    /** The pairing token, made by main for this start only. */
    token: string;
    /** Where the development WM and the lock live: no store and no token. */
    dataDir: string;
    /** The socket's own directory, when the socket path does not fit inside `dataDir`. */
    socketDir?: string;
    socketPath: string;
    wm: WarddThreadWm;
    /** Development only: where wardd appends its verbose log. */
    logFile?: string;
};

export type WarddStopTrigger =
    | 'quit'
    | 'window-closed'
    | 'render-process-gone'
    | 'destroyed'
    // Its socket file was removed while it ran, so no call reaches it any more.
    | 'socket-gone';
