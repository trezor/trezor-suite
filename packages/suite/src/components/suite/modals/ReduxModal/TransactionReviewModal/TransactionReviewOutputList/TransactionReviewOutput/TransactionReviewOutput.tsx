import { type ComponentType } from 'react';

import { type TransactionReviewFlowKind } from '@suite-common/transaction-review';

import { TransactionReviewDefaultOutput } from './TransactionReviewDefaultOutput';
import { type TransactionReviewOutputProps } from './TransactionReviewOutputProps';
import { TransactionReviewApprovalFlowOutput } from './flows/TransactionReviewApprovalFlowOutput';
import { TransactionReviewClaimFlowOutput } from './flows/TransactionReviewClaimFlowOutput';
import { TransactionReviewStakingFlowOutput } from './flows/TransactionReviewStakingFlowOutput';
import { TransactionReviewTronResourceFlowOutput } from './flows/TransactionReviewTronResourceFlowOutput';
import { TransactionReviewVaultFlowOutput } from './flows/TransactionReviewVaultFlowOutput';
import { TransactionReviewWrapFlowOutput } from './flows/TransactionReviewWrapFlowOutput';
import { useTransactionReviewFlow } from '../../TransactionReviewContext/useTransactionReviewContext';

// The rows of each flow. A flow words the rows it cares about and renders the default ones for
// the rest, so a new flow is one component and one entry here.
const FLOW_OUTPUTS: Record<
    TransactionReviewFlowKind,
    ComponentType<TransactionReviewOutputProps>
> = {
    approval: TransactionReviewApprovalFlowOutput,
    staking: TransactionReviewStakingFlowOutput,
    vault: TransactionReviewVaultFlowOutput,
    claim: TransactionReviewClaimFlowOutput,
    wrap: TransactionReviewWrapFlowOutput,
    tronResource: TransactionReviewTronResourceFlowOutput,
    payment: TransactionReviewDefaultOutput,
};

/** One screen of the device as a card, worded by the flow that composed the transaction. */
export const TransactionReviewOutput = ({ output, state }: TransactionReviewOutputProps) => {
    const FlowOutput = FLOW_OUTPUTS[useTransactionReviewFlow().kind];

    return <FlowOutput output={output} state={state} />;
};
