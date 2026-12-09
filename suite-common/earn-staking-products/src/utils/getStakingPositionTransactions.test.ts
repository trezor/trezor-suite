import { mockStakingTransaction } from '@suite-common/earn-staking-common/mocks';

import {
    type GetStakingOperation,
    getStakingPositionTransactions,
} from './getStakingPositionTransactions';

// A transaction stakes when its id says so, for the test's sake.
const getOperation: GetStakingOperation = ({ txid }) => {
    if (txid.startsWith('stake')) return 'stake';
    if (txid.startsWith('claim')) return 'claim';

    return undefined;
};

describe('getStakingPositionTransactions', () => {
    it('lists the staking transactions in order and the pending ones among them', () => {
        expect(
            getStakingPositionTransactions({
                transactions: [
                    mockStakingTransaction({ txid: 'stake-pending', blockHeight: undefined }),
                    mockStakingTransaction({ txid: 'transfer' }),
                    mockStakingTransaction({ txid: 'claim-confirmed' }),
                    mockStakingTransaction({ txid: 'stake-confirmed' }),
                ],
                getOperation,
            }),
        ).toEqual({
            transactions: [
                { txid: 'stake-pending', operation: 'stake' },
                { txid: 'claim-confirmed', operation: 'claim' },
                { txid: 'stake-confirmed', operation: 'stake' },
            ],
            pendingTransactions: [{ txid: 'stake-pending', operation: 'stake' }],
        });
    });
});
