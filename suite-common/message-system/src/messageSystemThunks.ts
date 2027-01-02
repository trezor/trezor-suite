import type { MessageSystemServiceDep } from '@suite-common/message-system-core';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { ACTION_PREFIX, messageSystemActions } from './messageSystemActions';
import { selectMessageSystem } from './messageSystemSelectors';
import { type MessageSystemRootState } from './messageSystemTypes';

type InitMessageSystemThunkState = MessageSystemRootState;

export type InitMessageSystemThunkDeps = WithServices<MessageSystemServiceDep>;

export const initMessageSystemThunk = createThunk<
    void,
    void,
    { state: InitMessageSystemThunkState; extra: InitMessageSystemThunkDeps }
>(`${ACTION_PREFIX}/init`, async (_, { dispatch, getState, extra }) => {
    await extra.services.messageSystemService.start(selectMessageSystem(getState()), snapshot => {
        const previous = selectMessageSystem(getState());
        dispatch(messageSystemActions.snapshot(snapshot, previous));
        // CoinJoin listens for this notification after the projection has been updated.
        if (previous.validMessages !== snapshot.validMessages) {
            dispatch(messageSystemActions.updateValidMessages(snapshot.validMessages));
        }
    });
});
