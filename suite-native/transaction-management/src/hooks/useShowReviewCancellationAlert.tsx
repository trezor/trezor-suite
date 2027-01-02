import { useCallback } from 'react';

import { cancelSignSendFormTransactionThunk } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useConfirmReviewCancellation } from './useConfirmReviewCancellation';

export const useShowReviewCancellationAlert = () => {
    const { dispatch } = useServices(injectDispatch);
    const confirmCancellation = useConfirmReviewCancellation();

    return useCallback(
        () => confirmCancellation(() => dispatch(cancelSignSendFormTransactionThunk())),
        [confirmCancellation, dispatch],
    );
};
