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

import {
    RPC_COMMITMENT,
    SOLANA_BLOCKHASH_VALIDITY_MS,
    SOLANA_CONFIRMATION_MAX_POLL_FAILURES,
    SOLANA_CONFIRMATION_POLL_INTERVAL_MS,
    SOLANA_PUSH_ERROR_CODES,
    type SolanaPushErrorCode,
} from '../constants';
import type { Blockhash, SolanaAPI } from '../types';

export class SolanaPushError extends Error {
    readonly code: SolanaPushErrorCode;

    constructor(code: SolanaPushErrorCode, message: string, options?: ErrorOptions) {
        super(message, options);
        this.name = 'SolanaPushError';
        this.code = code;
    }
}

// A landed transaction finalizes about 13 s after it lands, and it lands within the blockhash
// validity or never: past twice that, the backend is not answering for it.
const SOLANA_CONFIRMATION_TIMEOUT_MS = SOLANA_BLOCKHASH_VALIDITY_MS * 2;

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

const getConnectionLostError = (cause: unknown) =>
    new SolanaPushError(
        SOLANA_PUSH_ERROR_CODES.connectionLost,
        'Solana backend connection failure. The backend might be inaccessible or the connection is unstable.',
        { cause },
    );

const toSendError = (error: unknown) => {
    if (isExpiryRefusal(error)) {
        return new SolanaPushError(
            SOLANA_PUSH_ERROR_CODES.blockhashExpired,
            'The transaction has expired because too much time passed between signing and sending. Please try again.',
            { cause: error },
        );
    }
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

// Whether a transaction that landed is final; one that landed and failed is reported.
const isFinalized = (status: SignatureStatus) => {
    if (status.err) {
        const transactionError = getSolanaErrorFromTransactionError(status.err);

        throw new SolanaPushError(
            SOLANA_PUSH_ERROR_CODES.transactionFailed,
            `The transaction failed with Solana error code: ${transactionError.context.__code}.`,
            { cause: transactionError },
        );
    }

    return status.confirmationStatus === RPC_COMMITMENT;
};

// The status of the signature among the recent ones the backend keeps.
const getRecentStatus = async (api: SolanaAPI, signature: Signature) =>
    toSignatureStatusRead(await api.rpc.getSignatureStatuses([signature]).send());

// The status of the signature anywhere in the ledger.
const getLedgerStatus = async (api: SolanaAPI, signature: Signature) =>
    toSignatureStatusRead(
        await api.rpc.getSignatureStatuses([signature], { searchTransactionHistory: true }).send(),
    );

// After an expiry refusal only the ledger tells a transaction an earlier push landed from one that
// can never land, so a ledger that cannot be read leaves the push to be retried rather than called
// expired. After any other failure of the send the read is a best effort.
const findLedgerStatusAfterSend = async (
    api: SolanaAPI,
    signature: Signature,
    sendError: unknown,
): Promise<SignatureStatus | null> => {
    try {
        const { status } = await getLedgerStatus(api, signature);

        return status;
    } catch (error) {
        if (isExpiryRefusal(sendError)) {
            throw getConnectionLostError(error);
        }

        return null;
    }
};

const getBlockhashValidity = async (
    api: SolanaAPI,
    blockhash: Blockhash,
    minContextSlot: Slot | undefined,
): Promise<{ isValid: boolean; slot: Slot }> => {
    const { context, value } = await api.rpc
        .isBlockhashValid(blockhash, {
            commitment: RPC_COMMITMENT,
            ...(minContextSlot === undefined ? {} : { minContextSlot }),
        })
        .send();

    if (typeof value !== 'boolean') {
        throw new Error(OUT_OF_SHAPE_MESSAGE);
    }

    return { isValid: value, slot: context.slot };
};

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

type WaitForFinalizationParams = {
    api: SolanaAPI;
    signature: Signature;
    blockhash: Blockhash;
};

// Polls over HTTP rather than a subscription, so a dropped socket cannot fail a transaction that
// is landing. The lifetime of a decoded transaction carries no last valid height, so its expiry is
// read from the backend: a blockhash the finalized bank no longer accepts can land nowhere. A bank
// that has not seen the blockhash yet, on a node behind the one that served it, does not accept it
// either, so only a bank at or after one that held it valid tells that it expired.
const waitForFinalization = async ({ api, signature, blockhash }: WaitForFinalizationParams) => {
    const deadline = Date.now() + SOLANA_CONFIRMATION_TIMEOUT_MS;
    let failures = 0;
    let lastValidSlot: Slot | undefined;

    while (Date.now() < deadline) {
        try {
            const { status } = await getRecentStatus(api, signature);

            if (status) {
                if (isFinalized(status)) {
                    return;
                }
            } else {
                // A node behind the last bank that held the blockhash valid refuses to answer.
                const validity = await getBlockhashValidity(api, blockhash, lastValidSlot);

                if (validity.isValid) {
                    lastValidSlot = validity.slot;
                } else {
                    // The status was read before the expiry, possibly on another node: only a ledger
                    // read in a bank at or after the expiry tells a transaction that can no longer
                    // land from one that just did.
                    const ledger = await getLedgerStatus(api, signature);

                    if (ledger.status !== null) {
                        if (isFinalized(ledger.status)) {
                            return;
                        }
                    } else if (lastValidSlot !== undefined && ledger.slot >= validity.slot) {
                        throw new SolanaPushError(
                            SOLANA_PUSH_ERROR_CODES.blockhashExpired,
                            `Please make sure that you submit the transaction within ${SOLANA_BLOCKHASH_VALIDITY_MS / 1000} seconds after signing.`,
                        );
                    }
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

        await wait(SOLANA_CONFIRMATION_POLL_INTERVAL_MS);
    }

    throw new SolanaPushError(
        SOLANA_PUSH_ERROR_CODES.confirmationUnknown,
        'The transaction may have been sent, but its confirmation could not be verified. Check the account history before sending it again.',
    );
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

    try {
        await sendTransactionWithoutConfirmingFactory({ rpc: broadcastApi.rpc })(transaction, {
            commitment: RPC_COMMITMENT,
            skipPreflight: false,
        });
    } catch (error) {
        // A node that already processed it or a ledger that holds it means an earlier push sent it,
        // and a lost answer means this one may have: either is confirmed rather than refused, so the
        // push ends finalized, expired or unknown, never in a signature the chain may still take.
        const isAlreadyProcessed = isSolanaError(
            getPreflightFailureCause(error),
            SOLANA_ERROR__TRANSACTION_ERROR__ALREADY_PROCESSED,
        );
        const mayHaveBeenSent = isAlreadyProcessed || mayHaveReachedNode(error);
        const ledgerStatus = isAlreadyProcessed
            ? null
            : await findLedgerStatusAfterSend(api, signature, error);

        if (!mayHaveBeenSent && ledgerStatus === null) {
            throw toSendError(error);
        }

        // Settled long ago, it may be out of the recent statuses the confirmation polls.
        if (ledgerStatus !== null && isFinalized(ledgerStatus)) {
            return signature;
        }
    }

    await waitForFinalization({ api, signature, blockhash });

    return signature;
};
