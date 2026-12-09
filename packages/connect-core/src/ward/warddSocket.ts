/**
 * The way to wardd from Node: its unix domain socket (a named pipe on Windows), one JSON frame per
 * line. Browsers and React Native get `warddSocket.browser.ts` / `.native.ts` instead (see
 * `package.json`), which refuse: wardd is not reachable from a web page, by design.
 */
import net from 'net';
import os from 'os';
import path from 'path';

/** One frame per line; a line longer than this closes the connection. */
const MAX_LINE_BYTES = 16 * 1024 * 1024;

export interface WarddStream {
    /** send one frame (without its newline) */
    write(line: string): void;
    close(): void;
    onLine(listener: (line: string) => void): void;
    onClose(listener: () => void): void;
}

/** wardd's default socket: `~/.trezor-ward/wardd.sock`, or the user's named pipe on Windows. */
export const defaultWarddSocket = () =>
    process.platform === 'win32'
        ? `\\\\.\\pipe\\trezor-wardd-${os.userInfo().username}`
        : path.join(os.homedir(), '.trezor-ward', 'wardd.sock');

export const openWarddSocket = (socketPath: string): Promise<WarddStream> =>
    new Promise((resolve, reject) => {
        const socket = net.createConnection(socketPath);
        socket.once('error', reject);
        socket.once('connect', () => {
            socket.off('error', reject);
            const lineListeners: ((line: string) => void)[] = [];
            const closeListeners: (() => void)[] = [];
            let buffered = '';
            socket.setEncoding('utf8');
            socket.on('data', (chunk: string) => {
                buffered += chunk;
                let end = buffered.indexOf('\n');
                while (end >= 0) {
                    const line = buffered.slice(0, end);
                    buffered = buffered.slice(end + 1);
                    if (line.trim()) lineListeners.forEach(listener => listener(line));
                    end = buffered.indexOf('\n');
                }
                if (Buffer.byteLength(buffered) > MAX_LINE_BYTES) socket.destroy();
            });
            socket.on('error', () => socket.destroy());
            socket.on('close', () => closeListeners.forEach(listener => listener()));
            resolve({
                write: line => {
                    if (!socket.destroyed) socket.write(`${line}\n`);
                },
                close: () => socket.end(),
                onLine: listener => lineListeners.push(listener),
                onClose: listener => closeListeners.push(listener),
            });
        });
    });
