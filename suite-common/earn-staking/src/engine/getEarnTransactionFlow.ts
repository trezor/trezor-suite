import type {
    StakingOperation,
    StakingProductDescriptor,
    StakingStep,
} from '@suite-common/earn-staking-common';
import type { EarnTransactionFlow } from '@suite-common/wallet-core';

const EARN_TRANSACTION_FLOWS: Record<StakingOperation, EarnTransactionFlow> = {
    stake: 'stake',
    unstake: 'unstake',
    withdraw: 'withdraw',
    claim: 'claim',
    vote: 'vote',
    redelegate: 'vote',
};

type GetEarnTransactionFlowParams = {
    descriptor: Pick<StakingProductDescriptor, 'transactionFlows'>;
    operation: StakingOperation;
    step: Pick<StakingStep, 'transactionFlow'>;
};

export const getEarnTransactionFlow = ({
    descriptor,
    operation,
    step,
}: GetEarnTransactionFlowParams): EarnTransactionFlow =>
    step.transactionFlow ??
    descriptor.transactionFlows[operation] ??
    EARN_TRANSACTION_FLOWS[operation];
