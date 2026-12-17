import { useSelector } from 'react-redux';

import { cancelSignSendFormTransactionThunk, selectSend } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { TransactionReviewComposed } from './TransactionReviewComposed';
import { type TransactionReviewSourceProps } from './TransactionReviewSourceProps';

type TransactionReviewSendBodyProps = TransactionReviewSourceProps & {
    tryAgainSignTx: () => void;
};

/**
 * The transaction the send form holds. A trade composes it there too, and differs only in how it
 * is signed again.
 */
export const TransactionReviewSendBody = ({
    decision,
    tryAgainSignTx,
    children,
}: TransactionReviewSendBodyProps) => {
    const { precomposedTx, precomposedForm, serializedTx, resolvedEthereumNonce } =
        useSelector(selectSend);
    const { dispatch } = useServices(injectDispatch);

    return (
        <TransactionReviewComposed
            source="send"
            decision={decision}
            precomposedTx={precomposedTx}
            precomposedForm={precomposedForm}
            serializedTx={serializedTx}
            // Resolved when the transaction is signed, unless the form was given one.
            ethereumNonce={resolvedEthereumNonce ?? precomposedForm?.ethereumNonce}
            tryAgainSignTx={tryAgainSignTx}
            cancelSignTx={() => dispatch(cancelSignSendFormTransactionThunk())}
        >
            {children}
        </TransactionReviewComposed>
    );
};
