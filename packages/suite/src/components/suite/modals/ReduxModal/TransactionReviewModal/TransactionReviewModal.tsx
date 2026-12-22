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
import { type FormState } from '@suite-common/wallet-types';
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
import { cancelSignTronFreezeTxThunk } from '#src/actions/wallet/tron-stake/cancelSignTronFreezeTx';
import { useSelector } from '#src/hooks/suite/useSelector';
import { selectLidoReview } from '#src/selectors/wallet/lidoSelectors';

import { TransactionReviewModalBody } from './TransactionReviewModalBody';
import { TransactionReviewModalExchange } from './TransactionReviewModalExchange';
import { type TransactionReviewModalProps } from './TransactionReviewModalProps';
import { TransactionReviewModalSell } from './TransactionReviewModalSell';
import { type TransactionReview } from './utils';

// This modal is opened either in Device (button request) or User (push tx) context
// contexts are distinguished by `type` prop
export const TransactionReviewModal = ({ type, decision }: TransactionReviewModalProps) => {
    const lidoReview = useSelector(selectLidoReview);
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

    const getReviewSource = (): {
        review: TransactionReview;
        precomposedForm: FormState | undefined;
        cancelSignTx: () => void;
    } => {
        if (lidoReview) {
            const { sessionKey, attempt, precomposedForm } = lidoReview;

            return {
                review: { source: 'lido', txInfoState: lidoReview },
                precomposedForm,
                cancelSignTx: () => dispatch(cancelStakingStepThunk({ sessionKey, attempt })),
            };
        }

        if (tronStakeTxReview.precomposedTx) {
            return {
                review: { source: 'tronStake', txInfoState: tronStakeTxReview },
                precomposedForm: tronStakeTxReview.precomposedForm,
                cancelSignTx: () => dispatch(cancelSignTronFreezeTxThunk()),
            };
        }
        if (yieldTxReview.precomposedTx) {
            return {
                review: { source: 'yield', txInfoState: yieldTxReview },
                precomposedForm: yieldTxReview.precomposedForm,
                cancelSignTx: () => dispatch(cancelSignYieldTxThunk()),
            };
        }
        if (sendPrecomposedTx) {
            return {
                review: { source: 'send', txInfoState: send },
                precomposedForm: sendPrecomposedForm,
                cancelSignTx: () => dispatch(cancelSignSendFormTransactionThunk()),
            };
        }

        return {
            review: { source: 'stake', txInfoState: stake },
            precomposedForm: stakePrecomposedForm,
            cancelSignTx: () => dispatch(cancelSignStakingTx()),
        };
    };

    const { review, precomposedForm, cancelSignTx } = getReviewSource();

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
            tryAgainSignTx={handleTryAgainSignTx}
            cancelSignTx={cancelSignTx}
            isRbfConfirmedError={isRbfConfirmedError}
            precomposedForm={precomposedForm}
        />
    );
};
