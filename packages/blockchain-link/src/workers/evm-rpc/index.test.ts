import { EvmRpcWorker } from './index';

const OPEN = 1;
const CLOSED = 3;

const sockets: FakeSocket[] = [];

// Opens and answers only when told to, so a test decides what is still running.
class FakeSocket extends EventTarget {
    static readonly CONNECTING = 0;
    readyState = FakeSocket.CONNECTING;
    onopen?: () => void;
    onerror?: (event: Event) => void;
    private lastRequestId?: number;

    constructor() {
        super();
        sockets.push(this);
    }

    open() {
        this.readyState = OPEN;
        this.onopen?.();
    }

    close() {
        this.readyState = CLOSED;
    }

    fail() {
        this.readyState = CLOSED;
        const error = new Event('error');
        this.dispatchEvent(error);
        this.onerror?.(error);
        this.dispatchEvent(new Event('close'));
    }

    send(data: string) {
        this.lastRequestId = JSON.parse(data).id;
    }

    answer(result: string) {
        const data = JSON.stringify({ id: this.lastRequestId, result });
        this.dispatchEvent(Object.assign(new Event('message'), { data }));
    }
}

const tick = (ms = 1) => jest.advanceTimersByTimeAsync(ms);

const startConnecting = async () => {
    const worker = new EvmRpcWorker();
    worker.settings = { server: ['wss://rpc.test'] };
    const connecting = worker.connect();
    await tick();

    return { worker, connecting };
};

const connect = async () => {
    const { worker, connecting } = await startConnecting();
    const socket = sockets.at(-1)!;
    socket.open();
    await tick();
    socket.answer('0x1');

    return { worker, socket, client: await connecting };
};

describe('EvmRpcWorker cleanup', () => {
    const originalWebSocket = globalThis.WebSocket;

    beforeEach(() => {
        jest.useFakeTimers();
        sockets.length = 0;
        globalThis.WebSocket = FakeSocket as unknown as typeof WebSocket;
    });

    afterEach(() => {
        jest.useRealTimers();
        globalThis.WebSocket = originalWebSocket;
    });

    it('closes the socket and leaves another client of the same URL alone', async () => {
        const first = await connect();
        const second = await connect();
        const running = second.client.getBlockNumber();
        await tick();

        first.worker.cleanup();
        await tick();

        expect(first.socket.readyState).toBe(CLOSED);
        expect(second.socket.readyState).toBe(OPEN);
        second.socket.answer('0x5');
        await expect(running).resolves.toBe(5n);
    });

    it('closes a socket that was still opening', async () => {
        const { worker, connecting } = await startConnecting();
        const failure = connecting.catch((error: Error) => error.message);

        worker.cleanup();
        sockets[0]?.open();

        await expect(failure).resolves.toBe('All backends are down');
        expect(sockets.map(({ readyState }) => readyState)).toEqual([CLOSED]);
    });

    it('does not reconnect when opening fails after cleanup', async () => {
        const { worker, connecting } = await startConnecting();
        const failure = connecting.catch((error: Error) => error.message);

        worker.cleanup();
        sockets[0]?.fail();
        await tick(3000);

        await expect(failure).resolves.toBe('All backends are down');
        expect(sockets.map(({ readyState }) => readyState)).toEqual([CLOSED]);
    });

    it('reconnects on the next request after a dropped connection', async () => {
        const { worker, socket, client } = await connect();
        socket.fail();

        const running = client.getBlockNumber();
        await tick();
        const replacement = sockets[1]!;
        replacement.open();
        await tick();
        replacement.answer('0x5');

        await expect(running).resolves.toBe(5n);
        worker.cleanup();
        await tick();
        expect(replacement.readyState).toBe(CLOSED);
    });

    it('opens no other socket to retry an interrupted request', async () => {
        const { worker, client } = await connect();
        const failure = client.getBlockNumber().catch((error: Error) => error.message);
        await tick();

        worker.cleanup();
        await tick(1000);

        await expect(failure).resolves.toContain('disconnected');
        expect(sockets.map(({ readyState }) => readyState)).toEqual([CLOSED]);
    });
});
