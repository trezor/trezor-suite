import { selectYieldTxReview } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { cancelSignYieldTxThunk } from '#src/actions/wallet/stablecoin-yield/cancelSignYieldTx';
import { useSelector } from '#src/hooks/suite/useSelector';

import { TransactionReviewComposed } from './TransactionReviewComposed';
import { type TransactionReviewSourceProps } from './TransactionReviewSourceProps';

/** A transaction of the stablecoin yield forms. */
export const TransactionReviewYield = ({ decision, children }: TransactionReviewSourceProps) => {
    const { precomposedTx, precomposedForm, serializedTx } = useSelector(selectYieldTxReview);
    const { dispatch } = useServices(injectDispatch);

    return (
        <TransactionReviewComposed
            source="yield"
            decision={decision}
            precomposedTx={precomposedTx}
            precomposedForm={precomposedForm}
            serializedTx={serializedTx}
            ethereumNonce={precomposedForm?.ethereumNonce}
            cancelSignTx={() => dispatch(cancelSignYieldTxThunk())}
        >
            {children}
        </TransactionReviewComposed>
    );
};
