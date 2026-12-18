import { type ChildProcess, spawn } from 'node:child_process';
import { type Server, createServer, request } from 'node:http';
import { type Socket, connect } from 'node:net';

import { asNetworkSymbol } from '@suite-common/wallet-config';
import { SOLANA_MAINNET_GENESIS_HASH } from '@trezor/network-solana/constants';

import { getFreePort } from './anvil';
import { step } from './common';
import type { NetworkToEnable } from './pageObjects/settings/settingsPage';

// Public endpoint, so no secret is needed in CI. It rate-limits; SURFPOOL_FORK_URL points a run
// at a dedicated mainnet RPC instead.
const DEFAULT_FORK_URL = 'https://api.mainnet-beta.solana.com';
const STARTUP_TIMEOUT_MS = 60_000;
const STARTUP_POLL_INTERVAL_MS = 250;
const CONFIRMATION_TIMEOUT_MS = 30_000;
const OUTPUT_TAIL_LENGTH = 20_000;
// Surfpool shuts down gracefully on SIGTERM, which can stall; past this it is killed.
const STOP_GRACE_PERIOD_MS = 5_000;

export type SurfpoolForkOptions = {
    /** Mainnet RPC the fork reads accounts from on demand. Defaults to SURFPOOL_FORK_URL, then to the public endpoint. */
    forkUrl?: string;
    /** Milliseconds per slot. Defaults to 400, as on mainnet. */
    slotTimeMs?: number;
};

type SurfpoolForkConfig = Required<SurfpoolForkOptions>;

const getSurfpoolForkConfig = (options: SurfpoolForkOptions): SurfpoolForkConfig => ({
    forkUrl: options.forkUrl ?? process.env.SURFPOOL_FORK_URL ?? DEFAULT_FORK_URL,
    slotTimeMs: options.slotTimeMs ?? 400,
});

type SurfpoolPorts = { rpcPort: number; wsPort: number; studioPort: number };

const getSurfpoolArgs = (
    config: SurfpoolForkConfig,
    { rpcPort, wsPort, studioPort }: SurfpoolPorts,
) => [
    'start',
    '--rpc-url',
    config.forkUrl,
    '--host',
    '127.0.0.1',
    '--port',
    `${rpcPort}`,
    '--ws-port',
    `${wsPort}`,
    // Surfpool binds this port even with --no-studio; its default is fixed, which parallel
    // workers would share.
    '--studio-port',
    `${studioPort}`,
    '--slot-time',
    `${config.slotTimeMs}`,
    // Logs instead of the terminal UI, so the output can be kept for a failed test.
    '--no-tui',
    '--no-studio',
    '--no-deploy',
    '--disable-instruction-profiling',
    // No startup airdrop to the default Solana CLI keypair: tests fund the addresses they use.
    '--airdrop-amount',
    '0',
];

type SamePortProxy = { server: Server; upgradedSockets: Set<Socket> };

type RpcCall = { id?: unknown; method?: string };
type RpcReply = { id?: unknown; error?: { code: number; message: string } };
const RPC_ERROR_MESSAGE_LENGTH = 300;

const toArray = <T>(value: T | T[]) => (Array.isArray(value) ? value : [value]);

/**
 * The method and error of each failed JSON-RPC call Suite made, for the log of a failed test.
 * Surfpool does not log the calls it fails, such as an upstream mainnet RPC refusing a read.
 */
const describeRpcErrors = (requestBody: string, responseBody: string) => {
    try {
        const calls = toArray<RpcCall>(JSON.parse(requestBody));

        return toArray<RpcReply>(JSON.parse(responseBody)).flatMap(({ id, error }) => {
            if (!error) return [];
            const method = calls.find(call => call.id === id)?.method ?? 'unknown method';

            return [
                `${method} failed: ${error.code} ${error.message}`.slice(
                    0,
                    RPC_ERROR_MESSAGE_LENGTH,
                ),
            ];
        });
    } catch {
        return [];
    }
};

/**
 * Suite derives the WebSocket URL of a Solana backend from its RPC URL (`http` → `ws`, same port),
 * while Surfpool serves the two on separate ports. One port in front of both lets Suite connect as
 * it does to a real backend.
 */
const startSamePortProxy = (
    port: number,
    rpcPort: number,
    wsPort: number,
    onRpcError: (description: string) => void,
) =>
    new Promise<SamePortProxy>((resolve, reject) => {
        // `closeAllConnections` leaves upgraded sockets alone, and `close` waits for them, so the
        // proxy tracks the WebSockets Suite keeps open to destroy them on stop.
        const upgradedSockets = new Set<Socket>();
        const server = createServer((incoming, outgoing) => {
            const requestChunks: Buffer[] = [];
            const upstream = request(
                {
                    host: '127.0.0.1',
                    port: rpcPort,
                    method: incoming.method,
                    path: incoming.url,
                    headers: incoming.headers,
                },
                response => {
                    outgoing.writeHead(response.statusCode ?? 502, response.headers);
                    const responseChunks: Buffer[] = [];
                    response.on('data', (chunk: Buffer) => responseChunks.push(chunk));
                    response.on('end', () =>
                        describeRpcErrors(
                            Buffer.concat(requestChunks).toString(),
                            Buffer.concat(responseChunks).toString(),
                        ).forEach(onRpcError),
                    );
                    response.pipe(outgoing);
                },
            );
            upstream.on('error', () => {
                if (!outgoing.headersSent) outgoing.writeHead(502);
                outgoing.end();
            });
            incoming.on('data', (chunk: Buffer) => requestChunks.push(chunk));
            incoming.pipe(upstream);
        });

        server.on('upgrade', (incoming, socket: Socket, head) => {
            const upstream = connect(wsPort, '127.0.0.1', () => {
                const headerLines = [];
                for (let i = 0; i < incoming.rawHeaders.length; i += 2) {
                    headerLines.push(`${incoming.rawHeaders[i]}: ${incoming.rawHeaders[i + 1]}`);
                }
                upstream.write(
                    `${incoming.method} ${incoming.url} HTTP/${incoming.httpVersion}\r\n${headerLines.join('\r\n')}\r\n\r\n`,
                );
                upstream.write(head);
                upstream.pipe(socket);
                socket.pipe(upstream);
            });
            for (const tracked of [socket, upstream]) {
                upgradedSockets.add(tracked);
                tracked.once('close', () => upgradedSockets.delete(tracked));
            }
            upstream.on('error', () => socket.destroy());
            socket.on('error', () => upstream.destroy());
            upstream.once('close', () => socket.destroy());
            socket.once('close', () => upstream.destroy());
        });

        server.on('error', reject);
        server.listen(port, '127.0.0.1', () => resolve({ server, upgradedSockets }));
    });

// JSON numbers above 2^53 lose precision as JS numbers, so bigints are written as raw digits.
const serialize = (value: unknown) =>
    JSON.stringify(value, (_, item) =>
        typeof item === 'bigint' ? `__bigint__${item.toString()}` : item,
    ).replace(/"__bigint__(\d+)"/g, '$1');

type RpcResponse<T> = { result?: T; error?: { code: number; message: string } };

type SignatureStatus = { err: unknown; confirmationStatus: string | null } | null;

type ParsedTokenAccount = {
    account: { data: { parsed: { info: { tokenAmount: { amount: string } } } } };
};

export type SurfpoolTransaction = {
    slot: number;
    meta: { fee: number; err: unknown; preBalances: number[]; postBalances: number[] } | null;
    transaction: {
        signatures: string[];
        message: { accountKeys: { pubkey: string; signer: boolean; writable: boolean }[] };
    };
};

export type TimeTravelTarget =
    { absoluteEpoch: number } | { absoluteSlot: number } | { absoluteTimestamp: number };

/**
 * Local Surfpool fork of Solana mainnet. Accounts are read from mainnet on first use, and Suite
 * connects to the fork as a custom `solana` backend, so signed transactions are really executed
 * and the resulting chain state can be asserted.
 */
export class SurfpoolFork {
    private readonly config: SurfpoolForkConfig;
    private process: ChildProcess | undefined;
    private proxy: SamePortProxy | undefined;
    private port: number | undefined;
    private rpcPort: number | undefined;
    private requestId = 0;
    private output = '';

    constructor(options: SurfpoolForkOptions = {}) {
        this.config = getSurfpoolForkConfig(options);
    }

    /** The URL Suite connects to: RPC over HTTP, subscriptions over WebSocket on the same port. */
    get url() {
        if (this.port === undefined) {
            throw new Error('Surfpool fork not started');
        }

        return `http://127.0.0.1:${this.port}`;
    }

    /** Pass to `settingsPage.changeNetworks` to connect Suite to this fork. */
    get networkToEnable(): NetworkToEnable {
        return { symbol: asNetworkSymbol('sol'), backend: { type: 'solana', url: this.url } };
    }

    private get rpcUrl() {
        if (this.rpcPort === undefined) {
            throw new Error('Surfpool fork not started');
        }

        return `http://127.0.0.1:${this.rpcPort}`;
    }

    /** The latest surfpool output, for diagnosing a failed test. */
    get logTail() {
        return this.output;
    }

    private appendOutput(chunk: Buffer) {
        this.output = (this.output + chunk.toString()).slice(-OUTPUT_TAIL_LENGTH);
    }

    private async rpc<T>(method: string, params: unknown[] = []): Promise<T> {
        const response = await fetch(this.rpcUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: serialize({ jsonrpc: '2.0', id: ++this.requestId, method, params }),
        });
        if (!response.ok) {
            throw new Error(`${method} failed with HTTP ${response.status}`);
        }
        const body = (await response.json()) as RpcResponse<T>;
        if (body.error) {
            throw new Error(`${method} failed: ${body.error.message}`);
        }

        return body.result as T;
    }

    @step()
    async start() {
        this.rpcPort = await getFreePort();
        const wsPort = await getFreePort();
        const studioPort = await getFreePort();
        this.port = await getFreePort();

        const surfpoolProcess = spawn(
            process.env.SURFPOOL_BIN ?? 'surfpool',
            getSurfpoolArgs(this.config, { rpcPort: this.rpcPort, wsPort, studioPort }),
            { stdio: ['ignore', 'pipe', 'pipe'] },
        );
        this.process = surfpoolProcess;
        surfpoolProcess.stdout?.on('data', chunk => this.appendOutput(chunk));
        surfpoolProcess.stderr?.on('data', chunk => this.appendOutput(chunk));

        let exitReason: string | undefined;
        surfpoolProcess.on('error', error => {
            exitReason =
                'code' in error && error.code === 'ENOENT'
                    ? 'surfpool binary not found. Install it (`curl -sL https://run.surfpool.run/ | bash`) or set SURFPOOL_BIN.'
                    : error.message;
        });
        surfpoolProcess.on('exit', code => {
            exitReason ??= `surfpool exited with code ${code}`;
        });

        try {
            this.proxy = await startSamePortProxy(this.port, this.rpcPort, wsPort, description =>
                this.appendOutput(Buffer.from(`[proxy] ${description}\n`)),
            );
            await this.waitUntilReady(() => exitReason);
        } catch (error) {
            // The fixture only stops a fork that started, so a failed start must not leave
            // surfpool running.
            await this.stop();
            throw error;
        }
    }

    private async waitUntilReady(getExitReason: () => string | undefined) {
        const deadline = Date.now() + STARTUP_TIMEOUT_MS;
        let genesisHash: string | undefined;
        while (Date.now() < deadline) {
            const exitReason = getExitReason();
            if (exitReason) {
                throw new Error(`${exitReason}\n${this.output}`);
            }
            try {
                // The fork answers with the upstream's genesis hash. Suite takes any other hash
                // for devnet, and would treat the fork as a different network than `sol`.
                genesisHash = await this.rpc<string>('getGenesisHash');
                if (genesisHash === SOLANA_MAINNET_GENESIS_HASH) return;
            } catch {
                // Not listening yet, the fork is still being set up.
            }
            await new Promise(resolve => setTimeout(resolve, STARTUP_POLL_INTERVAL_MS));
        }

        throw new Error(
            genesisHash
                ? `surfpool forks ${this.config.forkUrl}, whose genesis hash ${genesisHash} is not mainnet's`
                : `surfpool did not start within ${STARTUP_TIMEOUT_MS} ms\n${this.output}`,
        );
    }

    @step()
    async stop() {
        const { proxy } = this;
        this.proxy = undefined;
        if (proxy) {
            const closed = new Promise(resolve => proxy.server.close(resolve));
            proxy.server.closeAllConnections();
            proxy.upgradedSockets.forEach(socket => socket.destroy());
            await closed;
        }

        const surfpoolProcess = this.process;
        this.process = undefined;
        if (!surfpoolProcess || surfpoolProcess.exitCode !== null) return;

        const exited = new Promise(resolve => surfpoolProcess.once('exit', resolve));
        surfpoolProcess.kill();
        const killTimer = setTimeout(() => surfpoolProcess.kill('SIGKILL'), STOP_GRACE_PERIOD_MS);
        await exited;
        clearTimeout(killTimer);
    }

    // Accounts

    /**
     * Writes the SOL balance of an account directly, with no transaction: Suite sees the balance
     * but no history entry. Use `airdrop` when the test needs an incoming transaction.
     */
    @step()
    async setBalance(address: string, lamports: bigint) {
        await this.rpc('surfnet_setAccount', [address, { lamports }]);
    }

    async getBalance(address: string) {
        const { value } = await this.rpc<{ value: number }>('getBalance', [
            address,
            { commitment: 'confirmed' },
        ]);

        return BigInt(value);
    }

    /** Sends SOL to an account in a real transaction, which Suite lists in the account's history. */
    @step()
    async airdrop(address: string, lamports: bigint) {
        const signature = await this.rpc<string>('requestAirdrop', [address, lamports]);
        await this.waitForConfirmation(signature);

        return signature;
    }

    // Tokens

    /**
     * Sets the SPL token balance of `owner`'s associated token account for `mint`, creating the
     * account if needed. No transaction: Suite sees the token, not a transfer.
     */
    @step()
    async setTokenBalance(owner: string, mint: string, amount: bigint, tokenProgram?: string) {
        await this.rpc('surfnet_setTokenAccount', [
            owner,
            mint,
            { amount },
            ...(tokenProgram ? [tokenProgram] : []),
        ]);
    }

    /** Sum over every token account `owner` holds for `mint`, in base units. */
    async getTokenBalance(owner: string, mint: string) {
        const { value } = await this.rpc<{ value: ParsedTokenAccount[] }>(
            'getTokenAccountsByOwner',
            [owner, { mint }, { encoding: 'jsonParsed', commitment: 'confirmed' }],
        );

        return value.reduce(
            (sum, { account }) => sum + BigInt(account.data.parsed.info.tokenAmount.amount),
            0n,
        );
    }

    // Transactions

    getSignaturesForAddress(address: string) {
        return this.rpc<{ signature: string; err: unknown; confirmationStatus: string | null }[]>(
            'getSignaturesForAddress',
            [address, { commitment: 'confirmed' }],
        );
    }

    getTransaction(signature: string) {
        return this.rpc<SurfpoolTransaction | null>('getTransaction', [
            signature,
            { encoding: 'jsonParsed', commitment: 'confirmed', maxSupportedTransactionVersion: 0 },
        ]);
    }

    private async waitForConfirmation(signature: string) {
        const deadline = Date.now() + CONFIRMATION_TIMEOUT_MS;
        while (Date.now() < deadline) {
            const { value } = await this.rpc<{ value: SignatureStatus[] }>('getSignatureStatuses', [
                [signature],
            ]);
            const [status] = value;
            if (status?.err) {
                throw new Error(`Transaction ${signature} failed: ${JSON.stringify(status.err)}`);
            }
            if (
                status?.confirmationStatus === 'confirmed' ||
                status?.confirmationStatus === 'finalized'
            ) {
                return;
            }
            await new Promise(resolve => setTimeout(resolve, STARTUP_POLL_INTERVAL_MS));
        }

        throw new Error(
            `Transaction ${signature} not confirmed within ${CONFIRMATION_TIMEOUT_MS} ms`,
        );
    }

    // Time

    /** Jumps the fork's clock forward, e.g. across epochs for staking activation and rewards. */
    @step()
    async timeTravel(target: TimeTravelTarget) {
        await this.rpc('surfnet_timeTravel', [target]);
    }
}
