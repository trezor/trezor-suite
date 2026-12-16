import {
    SOLANA_ERROR__JSON_RPC__SERVER_ERROR_SEND_TRANSACTION_PREFLIGHT_FAILURE,
    SOLANA_ERROR__RPC__TRANSPORT_HTTP_ERROR,
    SOLANA_ERROR__TRANSACTION_ERROR__ALREADY_PROCESSED,
    SOLANA_ERROR__TRANSACTION_ERROR__BLOCKHASH_NOT_FOUND,
    type Signature,
    type Slot,
    assertIsFullySignedTransaction,
    assertIsSendableTransaction,
    decompileTransactionMessageFetchingLookupTables,
    getBase16Encoder,
    getCompiledTransactionMessageDecoder,
    getSignatureFromTransaction,
    getSolanaErrorFromTransactionError,
    getTransactionDecoder,
    isSolanaError,
    isTransactionMessageWithDurableNonceLifetime,
    sendTransactionWithoutConfirmingFactory,
} from '@solana/kit';

import { resolveAfter } from '@trezor/utils';

import {
    RPC_COMMITMENT,
    SOLANA_CONFIRMATION_MAX_POLL_FAILURES,
    SOLANA_CONFIRMATION_POLL_INTERVAL_MS,
    SOLANA_CONFIRMATION_TIMEOUT_MS,
    SOLANA_PUSH_ERROR_CODES,
    SOLANA_PUSH_ERROR_MESSAGES,
    type SolanaPushErrorCode,
} from '../constants';
import type { Blockhash, SolanaAPI } from '../types';

type SolanaPushErrorOptions = {
    cause?: unknown;
    /** What the message names beyond the code's text, such as the on-chain error of a failed transaction. */
    detail?: string;
};

export class SolanaPushError extends Error {
    readonly code: SolanaPushErrorCode;

    constructor(code: SolanaPushErrorCode, { cause, detail }: SolanaPushErrorOptions = {}) {
        const message = SOLANA_PUSH_ERROR_MESSAGES[code];

        super(detail === undefined ? message : `${message} ${detail}`, { cause });
        this.name = 'SolanaPushError';
        this.code = code;
    }
}

const decodeTransaction = (rawTx: string) =>
    getTransactionDecoder().decode(getBase16Encoder().encode(rawTx));

export const getTransactionSignature = (rawTx: string): string =>
    getSignatureFromTransaction(decodeTransaction(rawTx));

const preparePushTransaction = async (rawTx: string, api: SolanaAPI) => {
    const transaction = decodeTransaction(rawTx);
    assertIsFullySignedTransaction(transaction);
    assertIsSendableTransaction(transaction);

    const compiledMessage = getCompiledTransactionMessageDecoder().decode(transaction.messageBytes);
    const message = await decompileTransactionMessageFetchingLookupTables(compiledMessage, api.rpc);
    if (isTransactionMessageWithDurableNonceLifetime(message)) {
        // TODO: Handle durable nonce transactions.
        throw new Error('Unimplemented: Confirming durable nonce transactions');
    }

    return { transaction, blockhash: message.lifetimeConstraint.blockhash };
};

// A send whose answer did not come back may still have reached the node: no answer at all (a
// timeout, a dropped connection, an unreadable body), or an HTTP 408 or 5xx of the backend or of
// the relay in front of it. A JSON-RPC refusal or any other HTTP refusal says it was not sent.
const mayHaveReachedNode = (error: unknown) =>
    !isSolanaError(error) ||
    (isSolanaError(error, SOLANA_ERROR__RPC__TRANSPORT_HTTP_ERROR) &&
        (error.context.statusCode === 408 || error.context.statusCode >= 500));

const getPreflightFailureCause = (error: unknown): unknown =>
    isSolanaError(error, SOLANA_ERROR__JSON_RPC__SERVER_ERROR_SEND_TRANSACTION_PREFLIGHT_FAILURE)
        ? error.cause
        : undefined;

const isExpiryRefusal = (error: unknown) =>
    isSolanaError(
        getPreflightFailureCause(error),
        SOLANA_ERROR__TRANSACTION_ERROR__BLOCKHASH_NOT_FOUND,
    );

const isAlreadyProcessedRefusal = (error: unknown) =>
    isSolanaError(
        getPreflightFailureCause(error),
        SOLANA_ERROR__TRANSACTION_ERROR__ALREADY_PROCESSED,
    );

const getConnectionLostError = (cause?: unknown) =>
    new SolanaPushError(SOLANA_PUSH_ERROR_CODES.connectionLost, { cause });

const toSendError = (error: unknown) => {
    if (isSolanaError(error, SOLANA_ERROR__RPC__TRANSPORT_HTTP_ERROR)) {
        return getConnectionLostError(error);
    }
    if (isSolanaError(error)) {
        return new Error(
            `Solana error code: ${error.context.__code}. Please try again or contact support.`,
            { cause: error },
        );
    }

    return error;
};

type SignatureStatusesResponse = Awaited<
    ReturnType<ReturnType<SolanaAPI['rpc']['getSignatureStatuses']>['send']>
>;

type SignatureStatus = NonNullable<SignatureStatusesResponse['value'][number]>;

// A read carries the slot of the bank that answered it.
type SignatureStatusRead = { status: SignatureStatus | null; slot: Slot };

// Any backend, a custom one included, may answer out of shape: an answer that is not one status, a
// status without `err` or a validity that is not a boolean is a failed read, never a transaction
// the backend does not hold, one that succeeded or a blockhash that expired.
const OUT_OF_SHAPE_MESSAGE = 'The Solana backend answered out of shape.';

const toSignatureStatusRead = ({
    context,
    value,
}: SignatureStatusesResponse): SignatureStatusRead => {
    const [status = null] = value;

    if (value.length !== 1 || (status !== null && !('err' in status))) {
        throw new Error(OUT_OF_SHAPE_MESSAGE);
    }

    return { status, slot: context.slot };
};

// Whether a status is the final success. Only a finalized status decides: one read at a lower
// commitment, with or without an error, may sit on a block the chain still skips, so the recent and
// the ledger reads judge it the same. A final failure is reported.
const isSucceeded = (status: SignatureStatus): boolean => {
    if (status.confirmationStatus !== RPC_COMMITMENT) return false;

    if (status.err) {
        const transactionError = getSolanaErrorFromTransactionError(status.err);

        throw new SolanaPushError(SOLANA_PUSH_ERROR_CODES.transactionFailed, {
            cause: transactionError,
            detail: `Solana error code: ${transactionError.context.__code}.`,
        });
    }

    return true;
};

const getTimeLeft = (deadline: number) => Math.max(deadline - Date.now(), 0);

// A read is given the time the push has left, so a backend that answers slowly cannot hold the
// push past its deadline; a read that runs out of time fails like one the backend refused.
const readWithin = async <T>(
    deadline: number,
    read: (abortSignal: AbortSignal) => Promise<T>,
): Promise<T> => {
    const controller = new AbortController();
    const timer = setTimeout(
        () => controller.abort(new DOMException('The push ran out of time.', 'TimeoutError')),
        getTimeLeft(deadline),
    );

    try {
        return await read(controller.signal);
    } finally {
        clearTimeout(timer);
    }
};

// The status of the signature among the recent ones the backend keeps.
const getRecentStatus = async (api: SolanaAPI, signature: Signature, abortSignal: AbortSignal) =>
    toSignatureStatusRead(await api.rpc.getSignatureStatuses([signature]).send({ abortSignal }));

// The status of the signature anywhere in the ledger.
const getLedgerStatus = async (api: SolanaAPI, signature: Signature, abortSignal: AbortSignal) =>
    toSignatureStatusRead(
        await api.rpc
            .getSignatureStatuses([signature], { searchTransactionHistory: true })
            .send({ abortSignal }),
    );

const getBlockhashValidity = async (
    api: SolanaAPI,
    blockhash: Blockhash,
    minContextSlot: Slot | undefined,
    abortSignal: AbortSignal,
): Promise<{ isValid: boolean; slot: Slot }> => {
    const { context, value } = await api.rpc
        .isBlockhashValid(blockhash, {
            commitment: RPC_COMMITMENT,
            ...(minContextSlot === undefined ? {} : { minContextSlot }),
        })
        .send({ abortSignal });

    if (typeof value !== 'boolean') {
        throw new Error(OUT_OF_SHAPE_MESSAGE);
    }

    return { isValid: value, slot: context.slot };
};

type PushContext = {
    api: SolanaAPI;
    signature: Signature;
    blockhash: Blockhash;
    /** When the push gives up as a whole. */
    deadline: number;
    /** The slot of the last bank that held the blockhash valid, once one did. */
    lastValidSlot: Slot | undefined;
};

type ExpiryCheck =
    | { kind: 'valid' }
    | { kind: 'landed'; status: SignatureStatus }
    | { kind: 'expired' }
    | { kind: 'uncertain' };

// Whether the blockhash can still land, read from the backend since a decoded transaction carries
// no last valid height. A bank that has not seen the blockhash yet, on a node behind the one that
// served it, refuses it like an expired one, so only a bank at or after one that held it valid
// tells that it expired: the slot of the last valid answer bounds the later reads, and a `false`
// with no earlier `true` is uncertain. A `false` is followed by a ledger read, the one place a
// transaction that landed and left the recent statuses still shows, and a null ledger read counts
// only from a bank at or after the one that refused the blockhash.
const checkExpiry = async (context: PushContext): Promise<ExpiryCheck> => {
    const { api, signature, blockhash, deadline } = context;
    const validity = await readWithin(deadline, abortSignal =>
        getBlockhashValidity(api, blockhash, context.lastValidSlot, abortSignal),
    );

    if (validity.isValid) {
        context.lastValidSlot = validity.slot;

        return { kind: 'valid' };
    }

    const ledger = await readWithin(deadline, abortSignal =>
        getLedgerStatus(api, signature, abortSignal),
    );

    if (ledger.status !== null) {
        return { kind: 'landed', status: ledger.status };
    }

    if (context.lastValidSlot !== undefined && ledger.slot >= validity.slot) {
        return { kind: 'expired' };
    }

    return { kind: 'uncertain' };
};

const waitPollInterval = (deadline: number) =>
    resolveAfter(Math.min(SOLANA_CONFIRMATION_POLL_INTERVAL_MS, getTimeLeft(deadline)));

type SendOnce = (abortSignal: AbortSignal) => Promise<unknown>;

// Sends until the node takes the transaction, or an earlier push turns out to have, and tells
// whether it is already final. A refusal as expired leaves nothing on the node, and it comes from
// a node that may be behind the one that served the blockhash, so the backend decides: while it
// holds the blockhash valid, or no bank has answered for it yet, the send is tried again after an
// interval, as long as the push has time left; a ledger that holds the transaction confirms the
// earlier push; an expiry is reported once a bank at or after one that held the blockhash valid
// refuses it. A node that already processed it, or a send whose answer was lost (the budget
// running out mid-send included), is confirmed rather than refused, so the push ends finalized,
// expired or unknown, never in a signature the chain may still take.
const sendUntilTaken = async (
    context: PushContext,
    sendOnce: SendOnce,
): Promise<'sent' | 'finalized'> => {
    const { api, signature, deadline } = context;

    for (;;) {
        // Nothing was sent by this push yet: out of time, it is left to be retried.
        if (getTimeLeft(deadline) === 0) {
            throw getConnectionLostError();
        }

        try {
            await readWithin(deadline, sendOnce);

            return 'sent';
        } catch (error) {
            if (isExpiryRefusal(error)) {
                const check = await checkExpiry(context).catch((cause: unknown) => {
                    // The ledger alone tells a transaction an earlier push landed from one that
                    // can never land, so a backend that cannot be read leaves the push to be
                    // retried rather than called expired.
                    throw getConnectionLostError(cause);
                });

                if (check.kind === 'landed') {
                    return isSucceeded(check.status) ? 'finalized' : 'sent';
                }

                if (check.kind === 'expired') {
                    throw new SolanaPushError(SOLANA_PUSH_ERROR_CODES.blockhashExpired, {
                        cause: error,
                    });
                }

                await waitPollInterval(deadline);
                continue;
            }

            const isAlreadyProcessed = isAlreadyProcessedRefusal(error);
            const mayHaveBeenSent = isAlreadyProcessed || mayHaveReachedNode(error);
            // After any other refusal the read is a best effort: a failed read refuses the send.
            const ledgerStatus = isAlreadyProcessed
                ? null
                : await readWithin(deadline, abortSignal =>
                      getLedgerStatus(api, signature, abortSignal),
                  )
                      .then(({ status }) => status)
                      .catch(() => null);

            if (!mayHaveBeenSent && ledgerStatus === null) {
                throw toSendError(error);
            }

            // Settled long ago, it may be out of the recent statuses the confirmation polls.
            if (ledgerStatus !== null && isSucceeded(ledgerStatus)) {
                return 'finalized';
            }

            return 'sent';
        }
    }
};

// Polls over HTTP rather than a subscription, so a dropped socket cannot fail a transaction that
// is landing. A status the backend does not hold is checked against the blockhash, as checkExpiry
// says; failed reads are tolerated up to a run of them, and the whole wait up to the deadline,
// after which the outcome is unknown.
const waitForFinalization = async (context: PushContext) => {
    const { api, signature, deadline } = context;
    let failures = 0;

    while (getTimeLeft(deadline) > 0) {
        try {
            const { status } = await readWithin(deadline, abortSignal =>
                getRecentStatus(api, signature, abortSignal),
            );

            if (status) {
                if (isSucceeded(status)) {
                    return;
                }
            } else {
                const check = await checkExpiry(context);

                if (check.kind === 'landed' && isSucceeded(check.status)) {
                    return;
                }

                if (check.kind === 'expired') {
                    throw new SolanaPushError(SOLANA_PUSH_ERROR_CODES.blockhashExpired);
                }
            }

            failures = 0;
        } catch (error) {
            if (error instanceof SolanaPushError) {
                throw error;
            }

            failures++;

            if (failures >= SOLANA_CONFIRMATION_MAX_POLL_FAILURES) {
                break;
            }
        }

        await waitPollInterval(deadline);
    }

    throw new SolanaPushError(SOLANA_PUSH_ERROR_CODES.confirmationUnknown);
};

/**
 * Sends a signed transaction and resolves with its signature once it is finalized. A transaction the
 * node already holds, from an earlier push whose confirmation was lost, is confirmed rather than
 * refused, so pushing the same bytes again is safe; so is a send whose answer was lost, which may
 * have reached the node. Failures a caller can act on are {@link SolanaPushError}s under a
 * {@link SOLANA_PUSH_ERROR_CODES} code.
 */
export const sendAndConfirmTransaction = async (
    rawTx: string,
    api: SolanaAPI,
    broadcastApi: SolanaAPI = api,
) => {
    const { transaction, blockhash } = await preparePushTransaction(rawTx, api);
    const signature = getSignatureFromTransaction(transaction);
    const context: PushContext = {
        api,
        signature,
        blockhash,
        deadline: Date.now() + SOLANA_CONFIRMATION_TIMEOUT_MS,
        lastValidSlot: undefined,
    };

    const sendOnce: SendOnce = abortSignal =>
        sendTransactionWithoutConfirmingFactory({ rpc: broadcastApi.rpc })(transaction, {
            abortSignal,
            commitment: RPC_COMMITMENT,
            skipPreflight: false,
        });

    if ((await sendUntilTaken(context, sendOnce)) === 'finalized') {
        return signature;
    }

    await waitForFinalization(context);

    return signature;
};
