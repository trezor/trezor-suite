import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { autoAnswerAddressRequestsThunk } from '../../../autoAnswerAddressRequestsThunk';
import { selectAutoAnswerableAddressRequests } from '../../../contactsSelectors';

/** Answers contacts' address requests as soon as the selected wallet can, without asking. */
export const useAutoAnswerAddressRequests = () => {
    const requests = useSelector(selectAutoAnswerableAddressRequests);
    const { dispatch } = useServices(injectDispatch);

    useEffect(() => {
        // Not aborted on cleanup: an answer stopped between the Trezor's attestation and the row
        // write would leave an address reserved but unrecorded. The thunk checks the wallet itself.
        if (requests.length > 0) dispatch(autoAnswerAddressRequestsThunk());
    }, [dispatch, requests]);
};
