import { type ModalRootState, closeModal, selectUserContextModalPayload } from '@suite/modal';
import { type Dispatch } from '@trezor/redux-utils';

type CancelTransactionReviewThunkState = ModalRootState;

export const cancelTransactionReviewThunk =
    () => (dispatch: Dispatch, getState: () => CancelTransactionReviewThunkState) => {
        const modal = selectUserContextModalPayload(getState());
        if (modal?.type !== 'review-transaction') return;

        modal.decision.resolve(false);
        dispatch(closeModal());
    };
