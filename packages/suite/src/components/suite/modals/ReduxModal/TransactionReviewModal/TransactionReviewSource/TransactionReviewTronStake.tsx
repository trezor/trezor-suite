import { selectTronStakeTxReview } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { cancelSignTronFreezeTxThunk } from '#src/actions/wallet/tron-stake/cancelSignTronFreezeTx';
import { useSelector } from '#src/hooks/suite/useSelector';

import { TransactionReviewComposed } from './TransactionReviewComposed';
import { type TransactionReviewSourceProps } from './TransactionReviewSourceProps';

/** A transaction of the Tron staking forms. */
export const TransactionReviewTronStake = ({
    decision,
    children,
}: TransactionReviewSourceProps) => {
    const { precomposedTx, precomposedForm, serializedTx } = useSelector(selectTronStakeTxReview);
    const { dispatch } = useServices(injectDispatch);

    return (
        <TransactionReviewComposed
            source="tronStake"
            decision={decision}
            precomposedTx={precomposedTx}
            precomposedForm={precomposedForm}
            serializedTx={serializedTx}
            ethereumNonce={undefined}
            cancelSignTx={() => dispatch(cancelSignTronFreezeTxThunk())}
        >
            {children}
        </TransactionReviewComposed>
    );
};
