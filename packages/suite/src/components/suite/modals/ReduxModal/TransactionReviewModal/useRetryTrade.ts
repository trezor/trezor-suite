import { closeModal } from '@suite/modal';
import { selectSend, sendFormActions } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch, injectGetState } from '@trezor/redux-utils';

export const useRetryTrade = () => {
    const { dispatch, getState } = useServices(injectDispatch, injectGetState);

    const isCurrentRetry = (retryId: string) => {
        const { attemptId, isRetryPending } = selectSend(getState());

        return isRetryPending && attemptId === retryId;
    };

    const closeRetry = (retryId: string) => {
        if (!isCurrentRetry(retryId)) return;

        dispatch(sendFormActions.discardTransaction());
        dispatch(closeModal());
    };

    const retryTrade = async (
        retryId: string,
        sendTransaction: (id: string) => Promise<boolean>,
    ) => {
        if (!isCurrentRetry(retryId)) return;

        const sent = await sendTransaction(retryId).catch(() => false);

        // A fee or composition error leaves no device request to close the waiting modal.
        if (!sent) closeRetry(retryId);
    };

    return { retryTrade, isCurrentRetry, closeRetry };
};
