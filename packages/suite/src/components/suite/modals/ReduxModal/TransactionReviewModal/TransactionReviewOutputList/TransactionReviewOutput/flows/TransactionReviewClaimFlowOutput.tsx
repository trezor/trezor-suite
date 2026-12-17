import { getIsClearSignedEvmClaimFlow } from '@suite-common/wallet-utils';

import { useTransactionReviewContext } from '../../../TransactionReviewContext/useTransactionReviewContext';
import { TransactionReviewAmountOutput } from '../TransactionReviewAmountOutput';
import { TransactionReviewDefaultOutput } from '../TransactionReviewDefaultOutput';
import { type TransactionReviewOutputProps } from '../TransactionReviewOutputProps';
import { TransactionReviewRecipientOutput } from '../TransactionReviewRecipientOutput';
import { TransactionReviewTextOutput } from '../TransactionReviewTextOutput';

const TITLE = 'TR_EARN_YIELD_REVIEW_CLAIM_TITLE';

/** A claim of yield rewards. */
export const TransactionReviewClaimFlowOutput = ({
    output,
    state,
}: TransactionReviewOutputProps) => {
    const { subject, device } = useTransactionReviewContext();
    const { account } = subject;

    switch (output.type) {
        case 'address':
        case 'regular_legacy':
            return (
                <TransactionReviewRecipientOutput
                    type={output.type}
                    title={TITLE}
                    value={output.value}
                    state={state}
                />
            );
        case 'data':
            // The device that clear-signs the claim shows its provider; any other shows the
            // calldata, which the row builder then passes as the value.
            return getIsClearSignedEvmClaimFlow(device, account.networkType) ? (
                <TransactionReviewTextOutput id="data" title={TITLE} state={state}>
                    {output.value}
                </TransactionReviewTextOutput>
            ) : (
                <TransactionReviewRecipientOutput type="data" value={output.value} state={state} />
            );
        case 'amount':
            return (
                <TransactionReviewAmountOutput
                    title={TITLE}
                    value={output.value}
                    token={output.token}
                    state={state}
                />
            );
        default:
            return <TransactionReviewDefaultOutput output={output} state={state} />;
    }
};
