import {
    type ConnectInitThunkDeps,
    type ConnectInitThunkState,
    connectInitThunk,
} from '@suite-common/connect-init';
import {
    type ConnectAccountBackendsThunkDeps,
    type ConnectAccountBackendsThunkState,
    connectAccountBackendsThunk,
} from '@suite-common/wallet-core';
import { createThunk } from '@trezor/redux-utils';

import { APP_INIT_ACTION_PREFIX } from './appInitConstants';

export type ConnectAndBlockchainInitThunkState = ConnectInitThunkState &
    ConnectAccountBackendsThunkState;

export type ConnectAndBlockchainInitThunkDeps = ConnectInitThunkDeps &
    ConnectAccountBackendsThunkDeps;

export const connectAndBlockchainInitThunk = createThunk<
    void,
    void,
    {
        state: ConnectAndBlockchainInitThunkState;
        extra: ConnectAndBlockchainInitThunkDeps;
    }
>(`${APP_INIT_ACTION_PREFIX}/connectAndBlockchainInitThunk`, async (_, { dispatch }) => {
    const connectResult = await dispatch(connectInitThunk());

    if (connectInitThunk.rejected.match(connectResult)) {
        console.error(`Connect init error: ${JSON.stringify(connectResult.error)}`);

        return;
    }

    const blockchainResult = await dispatch(connectAccountBackendsThunk());

    if (connectAccountBackendsThunk.rejected.match(blockchainResult)) {
        console.error(`Blockchain init error: ${JSON.stringify(blockchainResult.error)}`);
    }
});
