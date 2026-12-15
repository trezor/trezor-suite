import {
    type TransactionMessageBytes,
    assertIsBlockhash,
    compileTransaction,
    getBase16Codec,
    getBase16Encoder,
    getBase58Encoder,
    getCompiledTransactionMessageCodec,
    getTransactionDecoder,
    getTransactionEncoder,
    pipe,
} from '@solana/kit';

import type {
    SignatureBytes,
    Transaction,
    TransactionMessage,
    TransactionMessageWithFeePayer,
} from '../types';

/**
 * Converts a base58 blockhash to the hex the firmware's `SolanaBlockhash` message carries.
 */
export const getBlockhashHex = (blockhash: string) => {
    assertIsBlockhash(blockhash);

    return getBase16Codec().decode(getBase58Encoder().encode(blockhash));
};

const createTransactionShimCommon = (transaction: Transaction) => ({
    replaceBlockhash: (blockhash: string) => {
        assertIsBlockhash(blockhash);
        const messageCodec = getCompiledTransactionMessageCodec();
        const compiledMessage = messageCodec.decode(transaction.messageBytes);
        transaction = Object.freeze({
            ...transaction,
            messageBytes: messageCodec.encode({
                ...compiledMessage,
                lifetimeToken: blockhash,
            }) as TransactionMessageBytes,
            // The signatures made over the previous blockhash no longer verify.
            signatures: Object.freeze(
                Object.fromEntries(Object.keys(transaction.signatures).map(key => [key, null])),
            ),
        });
    },
    addSignature: (signerPubKey: string, signatureHex: string) => {
        if (signerPubKey in transaction.signatures) {
            const signatureBytes = getBase16Codec().encode(signatureHex) as SignatureBytes;
            transaction = Object.freeze({
                ...transaction,
                signatures: Object.freeze({
                    ...transaction.signatures,
                    [signerPubKey]: signatureBytes,
                }),
            });
        }
    },
    serializeMessage: () => getBase16Codec().decode(transaction.messageBytes),
    serialize: () => pipe(transaction, getTransactionEncoder().encode, getBase16Codec().decode),
});

export function createTransactionShim(
    message: TransactionMessage & TransactionMessageWithFeePayer,
) {
    const transaction = compileTransaction(message);

    return createTransactionShimCommon(transaction);
}

export function createTransactionShimFromHex(rawTx: string) {
    const txByteArray = getBase16Encoder().encode(rawTx);
    const transaction = getTransactionDecoder().decode(txByteArray);

    return createTransactionShimCommon(transaction);
}
