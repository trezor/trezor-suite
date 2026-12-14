import {
    type ContactsError,
    failContactAddressRequestAutoAnswer,
    startContactAddressRequestAutoAnswer,
} from '@suite-common/contacts';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import { createThunk } from '@trezor/redux-utils';
import { type Result, err } from '@trezor/type-utils';

import {
    type AnswerAddressRequestResult,
    type AnswerAddressRequestThunkDeps,
    type AnswerAddressRequestThunkState,
    answerAddressRequestThunk,
} from './answerAddressRequestThunk';
import {
    type AutoAnswerableAddressRequestsRootState,
    selectAutoAnswerableAddressRequests,
} from './contactsSelectors';

// No detail: a thrown error's message could name an address.
const UNEXPECTED_ERROR: ContactsError = { type: 'DeviceFailed', message: 'Unexpected error' };

type AutoAnswerAddressRequestsThunkState = AnswerAddressRequestThunkState &
    AutoAnswerableAddressRequestsRootState;

type AutoAnswerAddressRequestsThunkDeps = AnswerAddressRequestThunkDeps;

/**
 * Answers the address requests of the selected wallet's contacts without asking the user, one
 * after another. A request whose answer failed keeps the error and waits for the user, for the
 * contact to ask again, or for the inbox to start again.
 */
export const autoAnswerAddressRequestsThunk = createThunk<
    void,
    void,
    { state: AutoAnswerAddressRequestsThunkState; extra: AutoAnswerAddressRequestsThunkDeps }
>('@suite/contacts/autoAnswerAddressRequestsThunk', async (_, { dispatch, getState }) => {
    const staticSessionId = selectDeviceStaticSessionId(getState());

    if (!staticSessionId) {
        return;
    }

    const requests = selectAutoAnswerableAddressRequests(getState());

    // Marked before the first await, so the selector drops them and the effect does not start them
    // again.
    requests.forEach(({ npub, slip44 }) =>
        dispatch(startContactAddressRequestAutoAnswer({ staticSessionId, npub, slip44 })),
    );

    for (const { npub, slip44, requestedAt, accountKey } of requests) {
        // An answer acts for the wallet selected when it starts. After a switch it would find
        // nothing to answer, and the requests marked above would stay on "Sending…". So would
        // the rest if unwrap() rejected on a thrown error.
        const answered: Result<AnswerAddressRequestResult, ContactsError> =
            selectDeviceStaticSessionId(getState()) === staticSessionId
                ? await dispatch(
                      answerAddressRequestThunk({ npub, slip44, accountKey, isAutomatic: true }),
                  )
                      .unwrap()
                      .catch(() => err(UNEXPECTED_ERROR))
                : err({ type: 'WalletChanged' });

        if (!answered.success) {
            dispatch(
                failContactAddressRequestAutoAnswer({
                    staticSessionId,
                    npub,
                    slip44,
                    requestedAt,
                    error: answered.error,
                }),
            );
        }
    }
});
