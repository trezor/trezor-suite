import {
    legacyCreateStakeAccountTx,
    serializedV1Tx,
    v0WithLookupTablesTx,
    v0WithoutLookupTablesTx,
    v1WithConfigMessage,
} from './__fixtures__/signing.fixture';
import { buildTransferTransaction } from './connect';
import { getDecompiledMessage } from './signing';

const buildTransferMessage = (computeUnitPrice: string, computeUnitLimit: string) =>
    buildTransferTransaction(
        'ETxHeBBcuw9Yu4dGuP3oXrD12V5RECvmi8ogQ9PkjyVF',
        'FAeNERRWGL8xtnwtM5dWBUs9Z1y5fenSJcawu55NQSWk',
        '0.1',
        '7xpT7BDE7q1ZWhe6Pg8PHRYbqgDwNK3L2v97rEfsjMkn',
        50,
        { computeUnitPrice, computeUnitLimit },
    ).serializeMessage();

describe(getDecompiledMessage.name, () => {
    it('decompiles a legacy transaction message', () => {
        const decompiled = getDecompiledMessage(legacyCreateStakeAccountTx, false);

        expect(decompiled).toBeDefined();
        expect(decompiled?.baseFee.toString()).toBe('10000');
        expect(decompiled?.instructions).toHaveLength(2);
    });

    it('decompiles a v0 transaction message without lookup tables', () => {
        const decompiled = getDecompiledMessage(v0WithoutLookupTablesTx, false);

        expect(decompiled?.instructions).toEqual([
            expect.objectContaining({ type: 'transfer-sol' }),
        ]);
    });

    it('returns undefined for a v0 transaction with address lookup tables', () => {
        expect(getDecompiledMessage(v0WithLookupTablesTx, false)).toBeUndefined();
    });

    it('has no priority fee without ComputeBudget instructions', () => {
        const decompiled = getDecompiledMessage(v0WithoutLookupTablesTx, false);

        expect(decompiled?.priorityFee.toString()).toBe('0');
        expect(decompiled?.computeUnitPrice).toBeUndefined();
        expect(decompiled?.computeUnitLimit).toBeUndefined();
    });

    it('takes the priority fee of a legacy or v0 message from its compute unit price and limit', () => {
        const decompiled = getDecompiledMessage(buildTransferMessage('100000', '50000'), false);

        expect(decompiled?.priorityFee.toString()).toBe('5000');
        expect(decompiled?.computeUnitPrice).toBe(100000n);
        expect(decompiled?.computeUnitLimit).toBe(50000);
    });

    it('rounds the priority fee up to whole lamports', () => {
        const decompiled = getDecompiledMessage(buildTransferMessage('1', '200000'), false);

        expect(decompiled?.priorityFee.toString()).toBe('1');
    });

    it('decompiles a serialized v1 transaction', () => {
        const decompiled = getDecompiledMessage(serializedV1Tx, true);

        expect(decompiled?.baseFee.toString()).toBe('5000');
        expect(decompiled?.priorityFee.toString()).toBe('0');
        expect(decompiled?.instructions).toEqual([
            expect.objectContaining({ type: 'transfer-sol' }),
        ]);
    });

    it('takes the v1 priority fee and compute unit limit from the config', () => {
        // v1 ignores ComputeBudget instructions, they are decoded as other instructions.
        const decompiled = getDecompiledMessage(v1WithConfigMessage, false);

        expect(decompiled?.priorityFee.toString()).toBe('12345');
        expect(decompiled?.computeUnitPrice).toBeUndefined();
        expect(decompiled?.computeUnitLimit).toBe(200000);
        expect(decompiled?.instructions).toEqual([
            { type: 'other' },
            { type: 'other' },
            expect.objectContaining({ type: 'transfer-sol' }),
        ]);
    });
});
