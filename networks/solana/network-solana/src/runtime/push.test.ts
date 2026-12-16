import {
    SOLANA_ERROR__JSON_RPC__SERVER_ERROR_SEND_TRANSACTION_PREFLIGHT_FAILURE,
    SOLANA_ERROR__RPC__TRANSPORT_HTTP_ERROR,
    SOLANA_ERROR__TRANSACTION_ERROR__ALREADY_PROCESSED,
    SOLANA_ERROR__TRANSACTION_ERROR__BLOCKHASH_NOT_FOUND,
    SOLANA_ERROR__TRANSACTION_ERROR__INSUFFICIENT_FUNDS_FOR_FEE,
    SolanaError,
} from '@solana/kit';

import { buildTransferTransaction } from './connect';
import { SolanaPushError, getTransactionSignature, sendAndConfirmTransaction } from './push';
import {
    SOLANA_CONFIRMATION_MAX_POLL_FAILURES,
    SOLANA_CONFIRMATION_POLL_INTERVAL_MS,
    SOLANA_CONFIRMATION_TIMEOUT_MS,
    SOLANA_PUSH_ERROR_CODES,
    SOLANA_PUSH_ERROR_MESSAGES,
} from '../constants';
import type { SolanaAPI } from '../types';

const FEE_PAYER = 'GcUy7n96V4CLEupSJGAd2KbkR2bpmEfrBxpCzqy4Sfcr';
const RECEIVER = '4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi';
const BLOCKHASH = 'EkSnNWid2cvwEVnVx9aBqawnmiCNiDgp3gUdkDPTKN1N';

const createRawTx = () => {
    const transaction = buildTransferTransaction(
        FEE_PAYER,
        RECEIVER,
        '0.1',
        BLOCKHASH,
        1_000,
        undefined,
    );
    transaction.addSignature(FEE_PAYER, 'ab'.repeat(64));

    return transaction.serialize();
};

const RAW_TX = createRawTx();
const SIGNATURE = getTransactionSignature(RAW_TX);

type SignatureStatus = {
    confirmationStatus: 'processed' | 'confirmed' | 'finalized';
    err: unknown;
} | null;

type Failure = Error | DOMException;

// A response the backend gives in a shape other than the RPC promises.
class OutOfShape {
    constructor(readonly response: unknown) {}
}

// A backend that never answers: the read ends only when the push gives up on it.
class Hanging {}

type Answer<T> = T | Failure | OutOfShape | Hanging;

// A DOMException is no Error in the test realm, so it is told apart on its own.
const isFailure = (answer: unknown): answer is Failure =>
    answer instanceof Error || answer instanceof DOMException;

const send = <T>(answer: Answer<T>, toResponse: (value: T) => unknown = value => value) => ({
    send: (config?: { abortSignal?: AbortSignal }) => {
        if (isFailure(answer)) {
            return Promise.reject(answer);
        }

        if (answer instanceof Hanging) {
            return new Promise((_, reject) =>
                config?.abortSignal?.addEventListener('abort', () =>
                    reject(config.abortSignal?.reason),
                ),
            );
        }

        return Promise.resolve(answer instanceof OutOfShape ? answer.response : toResponse(answer));
    },
});

// The finalized bank of the first validity answer; each later answer comes from the next slot.
const VALIDITY_SLOT = 1_000n;

const pickInTurn = <T>(answers: T[], turn: number) => answers[Math.min(turn, answers.length - 1)];

type CreateApiParams = {
    /** The answer of the send, or its answers in order; the last one repeats. */
    sendTransaction?: Answer<string> | Answer<string>[];
    /** Answers of the polled status, in order; the last one repeats. */
    statuses?: Answer<SignatureStatus>[];
    /** The status a ledger read finds: after a refused send, or once the blockhash expired. */
    historyStatus?: Answer<SignatureStatus>;
    /** The slot of the bank that answers a ledger read. */
    historySlot?: bigint;
    /** Answers of the blockhash validity, in order; the last one repeats. */
    blockhashValidity?: Answer<boolean>[];
};

const createApi = ({
    sendTransaction = SIGNATURE,
    statuses = [{ confirmationStatus: 'finalized', err: null }],
    historyStatus = null,
    historySlot = VALIDITY_SLOT * 2n,
    blockhashValidity = [true],
}: CreateApiParams = {}) => {
    let poll = 0;
    let validityRead = 0;
    let sendAttempt = 0;
    const sendAnswers = Array.isArray(sendTransaction) ? sendTransaction : [sendTransaction];
    const rpc = {
        sendTransaction: jest.fn(() => {
            const answer = pickInTurn(sendAnswers, sendAttempt);
            sendAttempt++;

            return send(answer);
        }),
        getSignatureStatuses: jest.fn(
            (_signatures: string[], config?: { searchTransactionHistory?: boolean }) => {
                if (config?.searchTransactionHistory) {
                    return send(historyStatus, status => ({
                        context: { slot: historySlot },
                        value: [status],
                    }));
                }

                const answer = pickInTurn(statuses, poll);
                poll++;

                return send(answer, status => ({ context: { slot: 0n }, value: [status] }));
            },
        ),
        isBlockhashValid: jest.fn(() => {
            const slot = VALIDITY_SLOT + BigInt(validityRead);
            const answer = pickInTurn(blockhashValidity, validityRead);
            validityRead++;

            return send(answer, isValid => ({ context: { slot }, value: isValid }));
        }),
    };

    return { api: { clusterUrl: 'https://sol.example.com', rpc } as unknown as SolanaAPI, rpc };
};

const preflightFailure = (cause: SolanaError) =>
    new SolanaError(SOLANA_ERROR__JSON_RPC__SERVER_ERROR_SEND_TRANSACTION_PREFLIGHT_FAILURE, {
        cause,
    } as never);

const httpFailure = (statusCode = 502) =>
    new SolanaError(SOLANA_ERROR__RPC__TRANSPORT_HTTP_ERROR, {
        headers: new Headers(),
        message: 'Bad Gateway',
        statusCode,
    });

const timeoutFailure = () => new DOMException('The operation timed out.', 'TimeoutError');

// Runs the push to its end, letting the poll interval pass as often as it waits.
const push = async (api: SolanaAPI, broadcastApi?: SolanaAPI) => {
    const result = sendAndConfirmTransaction(RAW_TX, api, broadcastApi).then(
        signature => ({ signature }),
        (error: unknown) => ({ error }),
    );

    for (let i = 0; i < 100; i++) {
        await jest.advanceTimersByTimeAsync(SOLANA_CONFIRMATION_POLL_INTERVAL_MS);
    }

    return result;
};

const pushError = async (api: SolanaAPI) => {
    const result = await push(api);

    if (!('error' in result)) {
        throw new Error(`Expected a failed push, got ${result.signature}`);
    }

    return result.error;
};

describe('sendAndConfirmTransaction', () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('sends through the broadcast RPC and resolves once the transaction is finalized', async () => {
        const { api, rpc } = createApi({
            statuses: [
                null,
                { confirmationStatus: 'processed', err: null },
                { confirmationStatus: 'confirmed', err: null },
                { confirmationStatus: 'finalized', err: null },
            ],
        });
        const broadcast = createApi();

        await expect(push(api, broadcast.api)).resolves.toEqual({ signature: SIGNATURE });

        expect(broadcast.rpc.sendTransaction).toHaveBeenCalledTimes(1);
        expect(rpc.sendTransaction).not.toHaveBeenCalled();
        expect(rpc.getSignatureStatuses).toHaveBeenCalledTimes(4);
        expect(rpc.isBlockhashValid).toHaveBeenCalledTimes(1);
    });

    it('keeps confirming through failed polls', async () => {
        const { api } = createApi({
            statuses: [
                httpFailure(),
                httpFailure(),
                { confirmationStatus: 'finalized', err: null },
            ],
        });

        await expect(push(api)).resolves.toEqual({ signature: SIGNATURE });
    });

    it('confirms a transaction the node already processed instead of refusing it', async () => {
        const { api, rpc } = createApi({
            sendTransaction: preflightFailure(
                new SolanaError(SOLANA_ERROR__TRANSACTION_ERROR__ALREADY_PROCESSED),
            ),
        });

        await expect(push(api)).resolves.toEqual({ signature: SIGNATURE });

        expect(rpc.getSignatureStatuses).toHaveBeenCalledWith([SIGNATURE]);
    });

    it('confirms a transaction the ledger holds although its blockhash expired since', async () => {
        const { api } = createApi({
            sendTransaction: preflightFailure(
                new SolanaError(SOLANA_ERROR__TRANSACTION_ERROR__BLOCKHASH_NOT_FOUND),
            ),
            historyStatus: { confirmationStatus: 'finalized', err: null },
            statuses: [null],
            blockhashValidity: [false],
        });

        await expect(push(api)).resolves.toEqual({ signature: SIGNATURE });
    });

    it('reports a transaction the ledger holds as failed, without polling its recent status', async () => {
        const { api, rpc } = createApi({
            sendTransaction: preflightFailure(
                new SolanaError(SOLANA_ERROR__TRANSACTION_ERROR__BLOCKHASH_NOT_FOUND),
            ),
            historyStatus: { confirmationStatus: 'finalized', err: 'InsufficientFundsForFee' },
            statuses: [null],
            blockhashValidity: [false],
        });

        await expect(pushError(api)).resolves.toMatchObject({
            code: SOLANA_PUSH_ERROR_CODES.transactionFailed,
        });
        expect(rpc.getSignatureStatuses).toHaveBeenCalledTimes(1);
    });

    const expiryRefusal = () =>
        preflightFailure(new SolanaError(SOLANA_ERROR__TRANSACTION_ERROR__BLOCKHASH_NOT_FOUND));

    it('sends again a transaction a node behind the backend refused as expired', async () => {
        const { api, rpc } = createApi({
            sendTransaction: [expiryRefusal(), SIGNATURE],
            statuses: [null, { confirmationStatus: 'finalized', err: null }],
            blockhashValidity: [true],
        });

        await expect(push(api)).resolves.toEqual({ signature: SIGNATURE });

        expect(rpc.sendTransaction).toHaveBeenCalledTimes(2);
        expect(rpc.getSignatureStatuses).not.toHaveBeenCalledWith(
            [SIGNATURE],
            expect.objectContaining({ searchTransactionHistory: true }),
        );
    });

    it('reports an expired blockhash refused at send once the backend no longer holds it valid', async () => {
        const { api, rpc } = createApi({
            sendTransaction: expiryRefusal(),
            blockhashValidity: [true, false],
        });

        const error = await pushError(api);

        expect(error).toBeInstanceOf(SolanaPushError);
        expect(error).toMatchObject({
            code: SOLANA_PUSH_ERROR_CODES.blockhashExpired,
            message: SOLANA_PUSH_ERROR_MESSAGES[SOLANA_PUSH_ERROR_CODES.blockhashExpired],
        });
        expect(rpc.sendTransaction).toHaveBeenCalledTimes(2);
        expect(rpc.isBlockhashValid).toHaveBeenLastCalledWith(BLOCKHASH, {
            commitment: 'finalized',
            minContextSlot: VALIDITY_SLOT,
        });
    });

    it('keeps the slot the blockhash was valid at through a resend, so the poll can call it expired', async () => {
        const { api, rpc } = createApi({
            sendTransaction: [expiryRefusal(), SIGNATURE],
            statuses: [null],
            blockhashValidity: [true, false],
        });

        await expect(pushError(api)).resolves.toMatchObject({
            code: SOLANA_PUSH_ERROR_CODES.blockhashExpired,
        });
        expect(rpc.sendTransaction).toHaveBeenCalledTimes(2);
        expect(rpc.isBlockhashValid).toHaveBeenLastCalledWith(BLOCKHASH, {
            commitment: 'finalized',
            minContextSlot: VALIDITY_SLOT,
        });
    });

    it('gives a resend the time the push has left, and counts one cut short as possibly sent', async () => {
        const { api, rpc } = createApi({
            sendTransaction: [expiryRefusal(), new Hanging()],
            blockhashValidity: [true],
        });
        const result = sendAndConfirmTransaction(RAW_TX, api).then(
            signature => ({ signature }),
            (error: unknown) => ({ error }),
        );

        await jest.advanceTimersByTimeAsync(
            SOLANA_CONFIRMATION_TIMEOUT_MS + SOLANA_CONFIRMATION_POLL_INTERVAL_MS,
        );

        await expect(result).resolves.toMatchObject({
            error: { code: SOLANA_PUSH_ERROR_CODES.confirmationUnknown },
        });
        expect(rpc.sendTransaction).toHaveBeenCalledTimes(2);
    });

    it('leaves an expiry refusal to be pushed again while no bank held the blockhash valid', async () => {
        const { api, rpc } = createApi({
            sendTransaction: expiryRefusal(),
            blockhashValidity: [false],
        });

        await expect(pushError(api)).resolves.toMatchObject({
            code: SOLANA_PUSH_ERROR_CODES.connectionLost,
        });
        expect(rpc.sendTransaction.mock.calls.length).toBeGreaterThan(1);
    });

    it.each([
        { name: 'the ledger read fails', params: { historyStatus: httpFailure() } },
        {
            name: 'the ledger read answers out of shape',
            params: {
                historyStatus: new OutOfShape({ context: { slot: VALIDITY_SLOT }, value: [] }),
            },
        },
        { name: 'the validity read fails', params: { blockhashValidity: [httpFailure()] } },
    ] satisfies { name: string; params: CreateApiParams }[])(
        'leaves an expiry refusal to be pushed again when $name',
        async ({ params }) => {
            const { api, rpc } = createApi({
                sendTransaction: expiryRefusal(),
                blockhashValidity: [false],
                ...params,
            });

            await expect(pushError(api)).resolves.toMatchObject({
                code: SOLANA_PUSH_ERROR_CODES.connectionLost,
            });
            expect(rpc.sendTransaction).toHaveBeenCalledTimes(1);
        },
    );

    it('reports a send the backend refused over HTTP as a lost connection, without waiting', async () => {
        const { api, rpc } = createApi({ sendTransaction: httpFailure(429) });

        await expect(pushError(api)).resolves.toMatchObject({
            code: SOLANA_PUSH_ERROR_CODES.connectionLost,
        });
        expect(rpc.isBlockhashValid).not.toHaveBeenCalled();
    });

    it.each([
        { name: 'timed out', failure: timeoutFailure },
        { name: 'failed on the server', failure: () => httpFailure(502) },
        { name: 'timed out on the server', failure: () => httpFailure(408) },
        { name: 'never came back', failure: () => new TypeError('Failed to fetch') },
        {
            name: 'came back unreadable',
            failure: () => new SyntaxError('Unexpected end of JSON input'),
        },
    ])(
        'confirms a send whose answer $name, which may have reached the node',
        async ({ failure }) => {
            const { api } = createApi({
                sendTransaction: failure(),
                statuses: [null, { confirmationStatus: 'finalized', err: null }],
            });

            await expect(push(api)).resolves.toEqual({ signature: SIGNATURE });
        },
    );

    it('reports a lost send that never landed as expired once its blockhash is', async () => {
        const { api } = createApi({
            sendTransaction: timeoutFailure(),
            statuses: [null],
            blockhashValidity: [true, false],
        });

        await expect(pushError(api)).resolves.toMatchObject({
            code: SOLANA_PUSH_ERROR_CODES.blockhashExpired,
        });
    });

    it('reports an unknown outcome for a lost send when the backend stops answering', async () => {
        const { api } = createApi({
            sendTransaction: timeoutFailure(),
            statuses: [httpFailure()],
            historyStatus: httpFailure(),
        });

        await expect(pushError(api)).resolves.toMatchObject({
            code: SOLANA_PUSH_ERROR_CODES.confirmationUnknown,
        });
    });

    it('keeps the generic message for any other refusal', async () => {
        const { api } = createApi({
            sendTransaction: preflightFailure(
                new SolanaError(SOLANA_ERROR__TRANSACTION_ERROR__INSUFFICIENT_FUNDS_FOR_FEE),
            ),
        });

        const error = await pushError(api);

        expect(error).not.toBeInstanceOf(SolanaPushError);
        expect(error).toHaveProperty(
            'message',
            `Solana error code: ${SOLANA_ERROR__JSON_RPC__SERVER_ERROR_SEND_TRANSACTION_PREFLIGHT_FAILURE}. Please try again or contact support.`,
        );
    });

    it('reports a transaction that landed and failed, once the failure is final', async () => {
        const { api } = createApi({
            statuses: [{ confirmationStatus: 'finalized', err: 'InsufficientFundsForFee' }],
        });

        const error = await pushError(api);

        expect(error).toMatchObject({ code: SOLANA_PUSH_ERROR_CODES.transactionFailed });
        expect(error).toHaveProperty(
            'message',
            expect.stringContaining(
                SOLANA_PUSH_ERROR_MESSAGES[SOLANA_PUSH_ERROR_CODES.transactionFailed],
            ),
        );
    });

    it('keeps confirming a failure read below finality, on a block the chain may still skip', async () => {
        const { api } = createApi({
            statuses: [
                { confirmationStatus: 'processed', err: 'InstructionError' },
                { confirmationStatus: 'confirmed', err: 'InstructionError' },
                { confirmationStatus: 'finalized', err: null },
            ],
        });

        await expect(push(api)).resolves.toEqual({ signature: SIGNATURE });
    });

    it('gives a read the time the push has left and no more', async () => {
        const { api } = createApi({ statuses: [new Hanging()] });
        const result = sendAndConfirmTransaction(RAW_TX, api).then(
            signature => ({ signature }),
            (error: unknown) => ({ error }),
        );

        await jest.advanceTimersByTimeAsync(
            SOLANA_CONFIRMATION_TIMEOUT_MS + SOLANA_CONFIRMATION_POLL_INTERVAL_MS,
        );

        await expect(result).resolves.toMatchObject({
            error: { code: SOLANA_PUSH_ERROR_CODES.confirmationUnknown },
        });
    });

    it('reports a transaction whose blockhash expired before it landed', async () => {
        const { api } = createApi({ statuses: [null], blockhashValidity: [true, false] });

        await expect(pushError(api)).resolves.toMatchObject({
            code: SOLANA_PUSH_ERROR_CODES.blockhashExpired,
        });
    });

    it('reads the blockhash validity at or after the last bank that held it valid', async () => {
        const { api, rpc } = createApi({
            statuses: [null, null, { confirmationStatus: 'finalized', err: null }],
            blockhashValidity: [true, true],
        });

        await expect(push(api)).resolves.toEqual({ signature: SIGNATURE });

        expect(rpc.isBlockhashValid.mock.calls).toEqual([
            [BLOCKHASH, { commitment: 'finalized' }],
            [BLOCKHASH, { commitment: 'finalized', minContextSlot: VALIDITY_SLOT }],
        ]);
    });

    it('does not report an expired blockhash that no bank held valid yet', async () => {
        const { api } = createApi({
            statuses: [null, null, null, { confirmationStatus: 'finalized', err: null }],
            blockhashValidity: [false, false, true],
        });

        await expect(push(api)).resolves.toEqual({ signature: SIGNATURE });
    });

    it('reports an unknown outcome when no bank holds the blockhash valid', async () => {
        const { api } = createApi({ statuses: [null], blockhashValidity: [false] });

        await expect(pushError(api)).resolves.toMatchObject({
            code: SOLANA_PUSH_ERROR_CODES.confirmationUnknown,
        });
    });

    it('does not report an expired blockhash from a ledger read behind the bank that refused it', async () => {
        const { api } = createApi({
            statuses: [null],
            blockhashValidity: [true, false],
            historySlot: VALIDITY_SLOT,
        });

        await expect(pushError(api)).resolves.toMatchObject({
            code: SOLANA_PUSH_ERROR_CODES.confirmationUnknown,
        });
    });

    it('confirms a transaction the ledger holds once its blockhash expired, though the poll missed it', async () => {
        const { api } = createApi({
            statuses: [null],
            blockhashValidity: [true, false],
            historyStatus: { confirmationStatus: 'finalized', err: null },
        });

        await expect(push(api)).resolves.toEqual({ signature: SIGNATURE });
    });

    it('does not report an expired blockhash while the ledger cannot be read', async () => {
        const { api } = createApi({
            statuses: [null],
            blockhashValidity: [true, false],
            historyStatus: httpFailure(),
        });

        await expect(pushError(api)).resolves.toMatchObject({
            code: SOLANA_PUSH_ERROR_CODES.confirmationUnknown,
        });
    });

    it.each([
        {
            name: 'a status the backend does not hold',
            params: {
                statuses: [new OutOfShape({ context: { slot: 0n }, value: [] })],
                blockhashValidity: [true, false],
            },
        },
        {
            name: 'a status that succeeded',
            params: {
                statuses: [
                    new OutOfShape({
                        context: { slot: 0n },
                        value: [{ confirmationStatus: 'finalized' }],
                    }),
                ],
            },
        },
        {
            name: 'a blockhash that expired',
            params: {
                statuses: [null],
                blockhashValidity: [
                    true,
                    new OutOfShape({ context: { slot: VALIDITY_SLOT * 2n }, value: null }),
                ],
            },
        },
        {
            name: 'a transaction the ledger does not hold',
            params: {
                statuses: [null],
                blockhashValidity: [true, false],
                historyStatus: new OutOfShape({ context: { slot: VALIDITY_SLOT * 2n }, value: [] }),
            },
        },
    ] satisfies { name: string; params: CreateApiParams }[])(
        'does not read an answer out of shape as $name',
        async ({ params }) => {
            const { api } = createApi(params);

            await expect(pushError(api)).resolves.toMatchObject({
                code: SOLANA_PUSH_ERROR_CODES.confirmationUnknown,
            });
        },
    );

    it('reports an unknown outcome when the backend stops answering after the send', async () => {
        const { api, rpc } = createApi({ statuses: [httpFailure()] });

        await expect(pushError(api)).resolves.toMatchObject({
            code: SOLANA_PUSH_ERROR_CODES.confirmationUnknown,
        });
        expect(rpc.getSignatureStatuses).toHaveBeenCalledTimes(
            SOLANA_CONFIRMATION_MAX_POLL_FAILURES,
        );
    });

    it('reports an unknown outcome when the transaction never finalizes', async () => {
        const { api } = createApi({ statuses: [{ confirmationStatus: 'confirmed', err: null }] });

        await expect(pushError(api)).resolves.toMatchObject({
            code: SOLANA_PUSH_ERROR_CODES.confirmationUnknown,
        });
    });
});
