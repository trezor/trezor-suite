import { getBase16Encoder, getCompiledTransactionMessageDecoder } from '@solana/kit';

import {
    serializedLegacyTx,
    serializedV1Tx,
    v0WithLookupTablesTx,
    v1Message,
} from './__fixtures__/signing.fixture';
import { createTransactionShimFromHex, getBlockhashHex } from './shim';

const feePayer = 'GcUy7n96V4CLEupSJGAd2KbkR2bpmEfrBxpCzqy4Sfcr';
const signature = 'ab'.repeat(64);
const recentBlockhash = 'EkSnNWid2cvwEVnVx9aBqawnmiCNiDgp3gUdkDPTKN1N';

const decodeMessage = (messageHex: string) =>
    getCompiledTransactionMessageDecoder().decode(getBase16Encoder().encode(messageHex));

describe(createTransactionShimFromHex.name, () => {
    // v1 puts the signatures after the message, without a length prefix.
    it('adds the signature after the message of a v1 transaction', () => {
        const tx = createTransactionShimFromHex(serializedV1Tx);

        expect(tx.serializeMessage()).toBe(v1Message);

        tx.addSignature(feePayer, signature);

        expect(tx.serialize()).toBe(`${v1Message}${signature}`);
    });

    it.each([
        ['legacy', serializedLegacyTx],
        ['v0', `01${'00'.repeat(64)}${v0WithLookupTablesTx}`],
        ['v1', serializedV1Tx],
    ])('replaces the blockhash of a %s transaction', (_, serializedTx) => {
        const tx = createTransactionShimFromHex(serializedTx);
        const { lifetimeToken: _previousBlockhash, ...previousMessage } = decodeMessage(
            tx.serializeMessage(),
        );

        tx.replaceBlockhash(recentBlockhash);

        const { lifetimeToken, ...message } = decodeMessage(tx.serializeMessage());
        expect(lifetimeToken).toBe(recentBlockhash);
        expect(message).toEqual(previousMessage);
    });

    it('clears the signatures made over the previous blockhash', () => {
        const tx = createTransactionShimFromHex(serializedV1Tx);
        tx.addSignature(feePayer, signature);

        tx.replaceBlockhash(recentBlockhash);

        expect(tx.serialize()).toBe(`${tx.serializeMessage()}${'00'.repeat(64)}`);
    });

    it('rejects a value that is not a blockhash', () => {
        const tx = createTransactionShimFromHex(serializedV1Tx);

        expect(() => tx.replaceBlockhash('not-a-blockhash')).toThrow();
    });
});

describe(getBlockhashHex.name, () => {
    it('converts a base58 blockhash to hex', () => {
        expect(getBlockhashHex('11111111111111111111111111111111')).toBe('00'.repeat(32));
        expect(getBlockhashHex(recentBlockhash)).toHaveLength(64);
    });
});
