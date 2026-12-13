// Node's way to wardd: its unix domain socket (a named pipe on Windows), one JSON frame per line.
// Browsers and React Native resolve `warddSocket.browser.ts` / `.native.ts` instead (see
// `package.json`).
import net from 'net';
import os from 'os';
import path from 'path';

const MAX_LINE_BYTES = 16 * 1024 * 1024;

export interface WarddStream {
    /** Sends one frame, without its newline. */
    write(line: string): void;
    close(): void;
    onLine(listener: (line: string) => void): void;
    onClose(listener: () => void): void;
}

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
                const lines = (buffered + chunk).split('\n');
                buffered = lines.pop()!;
                for (const line of lines) {
                    if (line.trim()) lineListeners.forEach(listener => listener(line));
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
