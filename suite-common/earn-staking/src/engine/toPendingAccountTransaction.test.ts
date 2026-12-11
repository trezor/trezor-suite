import { mockStakingPendingTransaction } from '@suite-common/earn-staking-common/mocks';

import { toPendingAccountTransaction } from './toPendingAccountTransaction';

const pendingTransaction = mockStakingPendingTransaction();

describe('toPendingAccountTransaction', () => {
    it('stamps the txid, the time and the deadline on the placeholder', () => {
        expect(
            toPendingAccountTransaction({
                pendingTransaction,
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
                txid: 'tx1',
                blockHeight: 100,
                blockTime: 7,
                now: 0,
            }).deadline,
        ).toBe(229);
    });

    it('leaves the deadline out when the network reports no block time', () => {
        const placeholder = toPendingAccountTransaction({
            pendingTransaction,
            txid: 'tx1',
            blockHeight: 100,
            blockTime: 0,
            now: 0,
        });

        expect(placeholder).not.toHaveProperty('deadline');
        expect(placeholder).toMatchObject({ txid: 'tx1', blockHeight: undefined });
    });
});
