import { type TransactionReviewRowState } from '@suite-common/transaction-review';
import { type TransactionReviewOutput as TransactionReviewOutputType } from '@suite-common/wallet-types';
import { exhaustive } from '@trezor/type-utils';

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

/**
 * One screen of the device as a card. The flow that composed the transaction words the rows it
 * cares about and leaves the rest to the default ones.
 */
export const TransactionReviewOutput = ({ output, state }: TransactionReviewOutputProps) => {
    const { kind } = useTransactionReviewFlow();

    switch (kind) {
        case 'approval':
            return <TransactionReviewApprovalFlowOutput output={output} state={state} />;
        case 'staking':
            return <TransactionReviewStakingFlowOutput output={output} state={state} />;
        case 'vault':
            return <TransactionReviewVaultFlowOutput output={output} state={state} />;
        case 'claim':
            return <TransactionReviewClaimFlowOutput output={output} state={state} />;
        case 'wrap':
            return <TransactionReviewWrapFlowOutput output={output} state={state} />;
        case 'tronResource':
            return <TransactionReviewTronResourceFlowOutput output={output} state={state} />;
        case 'payment':
            return <TransactionReviewDefaultOutput output={output} state={state} />;
        default:
            return exhaustive(kind);
    }
};
