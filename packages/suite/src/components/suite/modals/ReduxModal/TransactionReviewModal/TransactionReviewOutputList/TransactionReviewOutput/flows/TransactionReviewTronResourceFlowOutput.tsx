import { TransactionReviewAmountOutput } from '../TransactionReviewAmountOutput';
import { TransactionReviewDefaultOutput } from '../TransactionReviewDefaultOutput';
import { type TransactionReviewOutputProps } from '../TransactionReviewOutputProps';
import { TransactionReviewRecipientOutput } from '../TransactionReviewRecipientOutput';

/** Tron staking for a resource, which goes to the account's own address, not to a recipient. */
export const TransactionReviewTronResourceFlowOutput = ({
    output,
    state,
}: TransactionReviewOutputProps) => {
    switch (output.type) {
        case 'address':
        case 'regular_legacy':
        case 'data':
            return (
                <TransactionReviewRecipientOutput
                    type={output.type}
                    title="TR_ADDRESS"
                    value={output.value}
                    state={state}
                />
            );
        case 'amount':
            return (
                <TransactionReviewAmountOutput
                    title="TR_ADDRESS"
                    value={output.value}
                    token={output.token}
                    state={state}
                />
            );
        default:
            return <TransactionReviewDefaultOutput output={output} state={state} />;
    }
};
