import {
    CARDANO_BLOCK_TIME_SECONDS,
    STELLAR_LEDGER_CLOSE_SECONDS,
    getPendingTransactionDeadline,
} from './pendingTransactionUtils';

describe('getPendingTransactionDeadline', () => {
    it.each([
        { network: 'a 12-second block', blockTimeSeconds: 12, deadline: 1_000_075 },
        { network: 'cardano', blockTimeSeconds: CARDANO_BLOCK_TIME_SECONDS, deadline: 1_000_045 },
        { network: 'stellar', blockTimeSeconds: STELLAR_LEDGER_CLOSE_SECONDS, deadline: 1_000_180 },
        { network: 'a 7-second block, rounded up', blockTimeSeconds: 7, deadline: 1_000_129 },
    ])(
        'keeps a pending transaction for fifteen minutes of blocks on $network',
        ({ blockTimeSeconds, deadline }) => {
            expect(
                getPendingTransactionDeadline({ blockHeight: 1_000_000, blockTimeSeconds }),
            ).toBe(deadline);
        },
    );
});
