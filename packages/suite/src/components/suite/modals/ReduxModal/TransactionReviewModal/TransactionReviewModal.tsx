import { selectFullSelectedAccount } from '@suite/account';
import { gotoThunk } from '@suite/router';
import { selectTransactionReview } from '@suite-common/transaction-review';
import {
    cancelSignSendFormTransactionThunk,
    selectPrecomposedSendForm,
    selectSendPrecomposedTx,
    selectStake,
    selectStakeAccount,
    selectStakePrecomposedForm,
    sendFormActions,
    stakeActions,
} from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { injectDispatch } from '@trezor/redux-utils';
import { exhaustive } from '@trezor/type-utils';

import {
    removeSendFormDraftThunk,
    signAndPushSendFormTransactionThunk,
} from '#src/actions/wallet/send/sendFormThunks';
import { cancelSignYieldTxThunk } from '#src/actions/wallet/stablecoin-yield/cancelSignYieldTx';
import {
    cancelSignTxThunk as cancelSignStakingTx,
    signTransactionThunk,
} from '#src/actions/wallet/stakeActions';
import { cancelSignTronFreezeTxThunk } from '#src/actions/wallet/tron-stake/cancelSignTronFreezeTx';
import { useSelector } from '#src/hooks/suite/useSelector';

import { TransactionReviewModalBody } from './TransactionReviewModalBody';
import { TransactionReviewModalExchange } from './TransactionReviewModalExchange';
import { TransactionReviewModalLayout } from './TransactionReviewModalLayout';
import { type TransactionReviewModalProps } from './TransactionReviewModalProps';
import { TransactionReviewModalSell } from './TransactionReviewModalSell';
import { TransactionReviewReplaceByFeeFailed } from './TransactionReviewReplaceByFeeFailed';

// This modal is opened either in Device (button request) or User (push tx) context
// contexts are distinguished by `type` prop
export const TransactionReviewModal = ({ type, decision }: TransactionReviewModalProps) => {
    const review = useSelector(selectTransactionReview);
    const stake = useSelector(selectStake);
    const sendPrecomposedForm = useSelector(selectPrecomposedSendForm);
    const sendPrecomposedTx = useSelector(selectSendPrecomposedTx);
    const stakePrecomposedForm = useSelector(selectStakePrecomposedForm);
    const stakeAccount = useSelector(selectStakeAccount);
    const selectedAccount = useSelector(selectFullSelectedAccount);
    const { dispatch } = useServices(injectDispatch);

    const { precomposedForm } = review.txInfoState;

    const cancelSignTx = () => {
        switch (review.source) {
            case 'tronStake':
                return dispatch(cancelSignTronFreezeTxThunk());
            case 'yield':
                return dispatch(cancelSignYieldTxThunk());
            case 'send':
                return dispatch(cancelSignSendFormTransactionThunk());
            case 'stake':
                return dispatch(cancelSignStakingTx());
            default:
                return exhaustive(review);
        }
    };

    const content =
        type === 'review-transaction-rbf-previous-transaction-mined-error' ? (
            <TransactionReviewReplaceByFeeFailed />
        ) : (
            <TransactionReviewModalLayout />
        );
    const isExchange = precomposedForm?.trading?.activeSection === 'exchange';
    const isSell = precomposedForm?.trading?.activeSection === 'sell';

    const handleSignAndPushSendTx = async () => {
        try {
            const result = await dispatch(
                signAndPushSendFormTransactionThunk({
                    formState: sendPrecomposedForm!,
                    precomposedTransaction: sendPrecomposedTx!,
                    selectedAccount: selectedAccount.account,
                }),
            ).unwrap();

            if (result?.success) {
                dispatch(removeSendFormDraftThunk());
                dispatch(gotoThunk({ routeName: 'wallet-index', preserveParams: true }));
            }
        } catch {
            // Error state is handled by signAndPushSendFormTransactionThunk.
        }
    };

    const handleStakeTx = async () => {
        if (!stakeAccount) return;

        dispatch(stakeActions.dispose());

        await dispatch(
            signTransactionThunk({
                accountKey: stakeAccount.key,
                formValues: stakePrecomposedForm!,
                transactionInfo: stake.precomposedTx as PrecomposedTransactionFinal,
            }),
        );
    };

    const handleTryAgainSignTx = async () => {
        if (sendPrecomposedForm && sendPrecomposedTx) {
            dispatch(sendFormActions.clearSignedTransactionData());
            await handleSignAndPushSendTx();
        } else if (stakePrecomposedForm && stake.precomposedTx) {
            await handleStakeTx();
        }
    };

    if (isExchange) {
        return (
            <TransactionReviewModalExchange
                decision={decision}
                review={review}
                cancelSignTx={cancelSignTx}
            >
                {content}
            </TransactionReviewModalExchange>
        );
    }

    if (isSell) {
        return (
            <TransactionReviewModalSell
                decision={decision}
                review={review}
                cancelSignTx={cancelSignTx}
            >
                {content}
            </TransactionReviewModalSell>
        );
    }

    return (
        <TransactionReviewModalBody
            decision={decision}
            review={review}
            tryAgainSignTx={handleTryAgainSignTx}
            cancelSignTx={cancelSignTx}
        >
            {content}
        </TransactionReviewModalBody>
    );
};
