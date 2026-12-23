import { selectFullSelectedAccount } from '@suite/account';
import { gotoThunk } from '@suite/router';
import { cancelStakingStepThunk } from '@suite-common/earn-staking';
import {
    cancelSignSendFormTransactionThunk,
    selectPrecomposedSendForm,
    selectSend,
    selectSendPrecomposedTx,
    selectStake,
    selectStakeAccount,
    selectStakePrecomposedForm,
    selectTronStakeTxReview,
    selectYieldTxReview,
    sendFormActions,
    stakeActions,
} from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { injectDispatch } from '@trezor/redux-utils';

import {
    removeSendFormDraftThunk,
    signAndPushSendFormTransactionThunk,
} from '#src/actions/wallet/send/sendFormThunks';
import { cancelSignYieldTxThunk } from '#src/actions/wallet/stablecoin-yield/cancelSignYieldTx';
import {
    cancelSignTxThunk as cancelSignStakingTx,
    signTransactionThunk,
} from '#src/actions/wallet/stakeActions';
import { retryStakingSigningThunk } from '#src/actions/wallet/staking/submitStakingStepThunk';
import { cancelSignTronFreezeTxThunk } from '#src/actions/wallet/tron-stake/cancelSignTronFreezeTx';
import { useSelector } from '#src/hooks/suite/useSelector';

import { TransactionReviewModalBody } from './TransactionReviewModalBody';
import { TransactionReviewModalExchange } from './TransactionReviewModalExchange';
import { type TransactionReviewModalProps } from './TransactionReviewModalProps';
import { TransactionReviewModalSell } from './TransactionReviewModalSell';
import { useStakingTxReview } from './useStakingTxReview';
import { getTransactionReview } from './utils';

// This modal is opened either in Device (button request) or User (push tx) context
// contexts are distinguished by `type` prop
export const TransactionReviewModal = ({ type, decision }: TransactionReviewModalProps) => {
    const send = useSelector(selectSend);
    const stake = useSelector(selectStake);
    const yieldTxReview = useSelector(selectYieldTxReview);
    const tronStakeTxReview = useSelector(selectTronStakeTxReview);
    const sendPrecomposedForm = useSelector(selectPrecomposedSendForm);
    const sendPrecomposedTx = useSelector(selectSendPrecomposedTx);
    const stakePrecomposedForm = useSelector(selectStakePrecomposedForm);
    const stakeAccount = useSelector(selectStakeAccount);
    const selectedAccount = useSelector(selectFullSelectedAccount);
    const { dispatch } = useServices(injectDispatch);

    const { stakingReview, stakingAccount, stakingTxReview } = useStakingTxReview();

    const review = getTransactionReview({
        tronStakeTxReview,
        yieldTxReview,
        send,
        stakingTxReview,
        stake,
    });
    const { precomposedForm } = review.txInfoState;

    const cancelStakingStep = () => {
        if (stakingReview === null) return;

        const { session, step } = stakingReview;
        const attempt = { sessionId: session.id, stepId: step.id, attemptId: step.attemptId };

        dispatch(cancelStakingStepThunk({ sessionKey: session.key, attempt }));
    };

    const cancelSignTx = () => {
        switch (review.source) {
            case 'tronStake':
                dispatch(cancelSignTronFreezeTxThunk());
                break;
            case 'yield':
                dispatch(cancelSignYieldTxThunk());
                break;
            case 'send':
                dispatch(cancelSignSendFormTransactionThunk());
                break;
            case 'staking':
                cancelStakingStep();
                break;
            case 'stake':
                dispatch(cancelSignStakingTx());
                break;
        }
    };

    const isRbfConfirmedError = type === 'review-transaction-rbf-previous-transaction-mined-error';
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
        } else if (review.source === 'staking' && stakingReview !== null) {
            const { session, step } = stakingReview;

            await dispatch(
                retryStakingSigningThunk({ sessionKey: session.key, feeLevel: step.feeLevel }),
            );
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
                isRbfConfirmedError={isRbfConfirmedError}
                precomposedForm={precomposedForm}
            />
        );
    }

    if (isSell) {
        return (
            <TransactionReviewModalSell
                decision={decision}
                review={review}
                cancelSignTx={cancelSignTx}
                isRbfConfirmedError={isRbfConfirmedError}
                precomposedForm={precomposedForm}
            />
        );
    }

    return (
        <TransactionReviewModalBody
            decision={decision}
            review={review}
            account={review.source === 'staking' ? (stakingAccount ?? undefined) : undefined}
            tryAgainSignTx={handleTryAgainSignTx}
            cancelSignTx={cancelSignTx}
            isRbfConfirmedError={isRbfConfirmedError}
            precomposedForm={precomposedForm}
        />
    );
};
