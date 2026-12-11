/**
 * A relay client for the tests: the unix socket, one JSON frame per line, behind the few calls the
 * tests make (`send`, `on('message')`, `once('close')`, `close`).
 */
import { EventEmitter } from 'events';
import { mkdtempSync } from 'fs';
import net from 'net';
import os from 'os';
import path from 'path';

/** A socket path in a fresh directory only this user can enter, as wardd requires. */
export const tmpSocketPath = () =>
    path.join(mkdtempSync(path.join(os.tmpdir(), 'wardd-')), 'wardd.sock');

export class LineClient extends EventEmitter {
    private buffered = '';

    private constructor(private readonly socket: net.Socket) {
        super();
        socket.setEncoding('utf8');
        socket.on('data', (chunk: string) => {
            this.buffered += chunk;
            let end = this.buffered.indexOf('\n');
            while (end >= 0) {
                const line = this.buffered.slice(0, end);
                this.buffered = this.buffered.slice(end + 1);
                if (line) this.emit('message', line);
                end = this.buffered.indexOf('\n');
            }
        });
        socket.on('close', () => this.emit('close'));
        socket.on('error', () => {});
    }

    static open(socketPath: string): Promise<LineClient> {
        return new Promise((resolve, reject) => {
            const socket = net.createConnection(socketPath);
            socket.once('connect', () => resolve(new LineClient(socket)));
            socket.once('error', reject);
        });
    }

    send(line: string) {
        this.socket.write(`${line}\n`);
    }

    /** Writes bytes as they are, with no line end: half a frame, or one that never ends. */
    sendRaw(data: string) {
        this.socket.write(data);
    }

    close() {
        this.socket.end();
    }
}
