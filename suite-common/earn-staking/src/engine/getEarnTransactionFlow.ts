import type { StakingOperation, StakingProductDescriptor } from '@suite-common/earn-staking-common';
import type { EarnTransactionFlow } from '@suite-common/wallet-core';

const EARN_TRANSACTION_FLOWS: Record<StakingOperation, EarnTransactionFlow> = {
    stake: 'stake',
    unstake: 'unstake',
    withdraw: 'withdraw',
    claim: 'claim',
    vote: 'vote',
    redelegate: 'vote',
};

type EarnTransactionFlowDescriptor = Pick<StakingProductDescriptor, 'transactionFlows'>;

export const getEarnTransactionFlow = (
    descriptor: EarnTransactionFlowDescriptor,
    operation: StakingOperation,
): EarnTransactionFlow =>
    descriptor.transactionFlows[operation] ?? EARN_TRANSACTION_FLOWS[operation];
