import { Translation } from '@suite/intl';

import { useTransactionReviewFlow } from '../../../TransactionReviewContext/useTransactionReviewContext';
import { TransactionReviewAmountOutput } from '../TransactionReviewAmountOutput';
import { TransactionReviewDataOutput } from '../TransactionReviewDataOutput';
import { TransactionReviewDefaultOutput } from '../TransactionReviewDefaultOutput';
import { type TransactionReviewOutputProps } from '../TransactionReviewOutputProps';
import { TransactionReviewTextOutput } from '../TransactionReviewTextOutput';

const COPY = {
    approve: {
        title: 'TR_APPROVE_TITLE',
        description: 'TR_APPROVE_DESCRIPTION',
        contractTitle: 'TR_CONTRACT_APPROVE_TITLE',
    },
    revoke: {
        title: 'TR_REVOKE_TITLE',
        description: 'TR_REVOKE_DESCRIPTION',
        contractTitle: 'TR_CONTRACT_REVOKE_TITLE',
    },
} as const;

/** A token approval or its revoke, on firmware that reviews it as one. */
export const TransactionReviewApprovalFlowOutput = ({
    output,
    state,
}: TransactionReviewOutputProps) => {
    const copy = COPY[useTransactionReviewFlow().evmTxType === 'revoke' ? 'revoke' : 'approve'];

    switch (output.type) {
        case 'address':
        case 'regular_legacy':
        case 'data':
            return (
                <TransactionReviewTextOutput id="data" title={copy.title} state={state}>
                    <Translation id={copy.description} />
                </TransactionReviewTextOutput>
            );
        case 'amount':
            return (
                <TransactionReviewAmountOutput
                    title={copy.title}
                    value={output.value}
                    token={output.token}
                    state={state}
                />
            );
        case 'contract':
            return (
                <TransactionReviewDataOutput
                    id="contract"
                    title={copy.contractTitle}
                    value={output.value}
                    state={state}
                />
            );
        default:
            return <TransactionReviewDefaultOutput output={output} state={state} />;
    }
};
