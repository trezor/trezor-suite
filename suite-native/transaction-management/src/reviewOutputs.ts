import { A } from '@mobily/ts-belt';

import type {
    TransactionReviewStatefulOutput,
    TransactionReviewSummaryOutput,
} from '@suite-common/wallet-types';
import {
    constructTransactionReviewOutputs,
    getDecreaseOutputId,
    getIsUpdatedSendFlow,
    getTransactionReviewOutputState,
} from '@suite-common/wallet-utils';
import type { GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

type ReviewedTransaction = Pick<
    Parameters<typeof constructTransactionReviewOutputs>[0],
    'account' | 'device' | 'precomposedForm' | 'precomposedTx'
>;

export type GetTransactionReviewOutputsParams = ReviewedTransaction & {
    buttonRequestsCount: number;
    isTransactionAlreadySigned: boolean;
};

// The steps the device walks the user through, each with how far the review got. They depend on
// the transaction alone, not on where it is kept: the send form's state, or a staking session.
export const getTransactionReviewOutputs = ({
    account,
    device,
    precomposedForm,
    precomposedTx,
    buttonRequestsCount,
    isTransactionAlreadySigned,
}: GetTransactionReviewOutputsParams): TransactionReviewStatefulOutput[] => {
    const outputs = constructTransactionReviewOutputs({
        account,
        decreaseOutputId: getDecreaseOutputId(precomposedTx, precomposedForm),
        device,
        precomposedForm,
        precomposedTx,
    });

    // The `fee` output is already included in the final transaction summary output.
    const reviewedOutputs = getIsUpdatedSendFlow(device)
        ? outputs
        : outputs.filter(output => output.type !== 'fee');

    return reviewedOutputs.map((output, outputIndex) => ({
        ...output,
        state: isTransactionAlreadySigned
            ? 'success'
            : getTransactionReviewOutputState(outputIndex, buttonRequestsCount),
    }));
};

export type GetTransactionReviewSummaryOutputParams = {
    precomposedTx: Pick<GeneralPrecomposedTransactionFinal, 'totalSpent' | 'fee'>;
    reviewOutputs: readonly TransactionReviewStatefulOutput[] | null;
    isTransactionAlreadySigned: boolean;
};

export const getTransactionReviewSummaryOutput = ({
    precomposedTx: { totalSpent, fee },
    reviewOutputs,
    isTransactionAlreadySigned,
}: GetTransactionReviewSummaryOutputParams): TransactionReviewSummaryOutput => {
    if (isTransactionAlreadySigned) {
        return { state: 'success', totalSpent, fee };
    }

    if (reviewOutputs && A.all(reviewOutputs, output => output.state === 'success')) {
        return { state: 'active', totalSpent, fee };
    }

    return { state: undefined, totalSpent, fee };
};
