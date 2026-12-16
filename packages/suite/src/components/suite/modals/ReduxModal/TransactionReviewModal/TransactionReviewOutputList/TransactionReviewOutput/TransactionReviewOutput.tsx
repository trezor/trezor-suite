import { type ComponentType } from 'react';

import {
    type TransactionReviewFlowKind,
    type TransactionReviewRowState,
} from '@suite-common/transaction-review';
import { type TransactionReviewOutput as TransactionReviewOutputType } from '@suite-common/wallet-types';

import { TransactionReviewDefaultOutput } from './TransactionReviewDefaultOutput';
import { TransactionReviewApprovalFlowOutput } from './flows/TransactionReviewApprovalFlowOutput';
import { TransactionReviewClaimFlowOutput } from './flows/TransactionReviewClaimFlowOutput';
import { TransactionReviewStakingFlowOutput } from './flows/TransactionReviewStakingFlowOutput';
import { TransactionReviewTronResourceFlowOutput } from './flows/TransactionReviewTronResourceFlowOutput';
import { TransactionReviewVaultFlowOutput } from './flows/TransactionReviewVaultFlowOutput';
import { TransactionReviewWrapFlowOutput } from './flows/TransactionReviewWrapFlowOutput';
import { useTransactionReviewFlow } from '../../TransactionReviewContext/useTransactionReviewContext';

export type TransactionReviewOutputProps = {
    output: TransactionReviewOutputType;
    state: TransactionReviewRowState;
};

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
