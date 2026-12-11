import { mockStakingPendingTransaction } from '@suite-common/earn-staking-common/mocks';

import { toPendingAccountTransaction } from './toPendingAccountTransaction';

const pendingTransaction = mockStakingPendingTransaction();

describe('toPendingAccountTransaction', () => {
    it('stamps the txid, the time and the deadline on the placeholder', () => {
        expect(
            toPendingAccountTransaction({
                pendingTransaction,
                networkType: 'ethereum',
                txid: 'tx1',
                blockHeight: 21_000_000,
                blockTime: 12,
                now: 1_777_000_000_500,
            }),
        ).toEqual({
            ...pendingTransaction,
            txid: 'tx1',
            blockTime: 1_777_000_000,
            blockHeight: undefined,
            deadline: 21_000_075,
        });
    });

    it('rounds the deadline up to a whole block', () => {
        expect(
            toPendingAccountTransaction({
                pendingTransaction,
                networkType: 'ethereum',
                txid: 'tx1',
                blockHeight: 100,
                blockTime: 7,
                now: 0,
            }).deadline,
        ).toBe(229);
    });

    it('leaves the deadline out while the block height is unknown', () => {
        expect(
            toPendingAccountTransaction({
                pendingTransaction,
                networkType: 'ethereum',
                txid: 'tx1',
                blockHeight: 0,
                blockTime: 12,
                now: 0,
            }),
        ).not.toHaveProperty('deadline');
    });

    it('keeps the deadline the kit fixed from the chain over the block-time estimate', () => {
        expect(
            toPendingAccountTransaction({
                pendingTransaction: { ...pendingTransaction, deadline: 1_000_150 },
                networkType: 'ethereum',
                txid: 'tx1',
                blockHeight: 21_000_000,
                blockTime: 12,
                now: 0,
            }).deadline,
        ).toBe(1_000_150);
    });

    it('estimates a cardano deadline from its average block, which its fee info does not report', () => {
        expect(
            toPendingAccountTransaction({
                pendingTransaction,
                networkType: 'cardano',
                txid: 'tx1',
                blockHeight: 12_000_000,
                blockTime: -1,
                now: 0,
            }).deadline,
        ).toBe(12_000_045);
    });

    it('leaves the deadline out when a network reports no block time and has no known one', () => {
        const placeholder = toPendingAccountTransaction({
            pendingTransaction,
            networkType: 'ethereum',
            txid: 'tx1',
            blockHeight: 100,
            blockTime: 0,
            now: 0,
        });

        expect(placeholder).not.toHaveProperty('deadline');
        expect(placeholder).toMatchObject({ txid: 'tx1', blockHeight: undefined });
    });
});
