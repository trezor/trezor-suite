import {
    type GetPositionParams,
    type StakingPosition,
    type StakingPositionDetails,
    type StakingProductDescriptor,
    type StakingProvider,
} from '@suite-common/earn-staking-common';

import {
    getPositionActivations,
    getPositionBalances,
    getPositionOperations,
    getPositionTargets,
    getPositionUnlocks,
    getSolanaStakingOperation,
    parseSolanaStakeAccounts,
} from './utils';
import { getStakingPositionStatus } from '../../utils/getStakingPositionStatus';
import { getStakingPositionTransactions } from '../../utils/getStakingPositionTransactions';
import { isStakingOperationPending } from '../../utils/isStakingOperationPending';

export type GetSolanaProductPositionParams = GetPositionParams & {
    descriptor: StakingProductDescriptor;
    provider: StakingProvider;
    ownsVoteAccount: (voteAccount: string | null) => boolean;
};

export const getSolanaProductPosition = ({
    descriptor,
    provider,
    account,
    productInfo,
    transactions,
    ownsVoteAccount,
}: GetSolanaProductPositionParams): StakingPosition | null => {
    const stakeAccounts = parseSolanaStakeAccounts(account).filter(({ voteAccount }) =>
        ownsVoteAccount(voteAccount),
    );

    // The account's history is kept by the account; the position holds only the stake operations
    // Suite broadcast and still waits on, which only a product Suite operates on owns.
    const { pendingTransactions: accountPendingTransactions } = getStakingPositionTransactions({
        transactions,
        getOperation: getSolanaStakingOperation,
    });
    const pendingTransactions =
        descriptor.operations.length === 0 ? [] : accountPendingTransactions;

    // A first stake confirms before the backend lists its stake account, so the pending
    // transaction alone makes the position until then.
    const isStakePending = isStakingOperationPending({ operation: 'stake', pendingTransactions });

    if (stakeAccounts.length === 0 && !isStakePending) {
        return null;
    }

    const rate = productInfo?.rate;
    const epoch = account.misc?.solEpoch ?? null;

    const balances = getPositionBalances({ stakeAccounts, rate, epoch });
    const status = getStakingPositionStatus({ balances, isStakePending });

    const activations = getPositionActivations({ balances });
    const unlocks = getPositionUnlocks({ balances });
    const targets = getPositionTargets({ stakeAccounts, provider });

    const operations = getPositionOperations({
        operations: descriptor.operations,
        balances,
    });

    const details: StakingPositionDetails = {
        kind: 'solana-stake-accounts',
        epoch,
        stakeAccounts: stakeAccounts.map(
            ({ status: stakeAccountStatus, stake, rentExemptReserve, activationEpoch }) => ({
                status: stakeAccountStatus,
                stake,
                rentExemptReserve,
                activationEpoch,
            }),
        ),
    };

    return {
        productId: descriptor.id,
        status,
        lockup: 'locked',
        balances,
        activations,
        unlocks,
        targets,
        operations,
        pendingTransactions,
        warnings: [],
        details,
        revalidateAt: null,
    };
};
