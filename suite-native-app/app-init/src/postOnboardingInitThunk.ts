import {
    type MessageSystemRootState,
    selectActiveKillswitchMessage,
} from '@suite-common/message-system';
import {
    type InitTokenDefinitionsThunkDeps,
    type InitTokenDefinitionsThunkState,
    periodicCheckTokenDefinitionsThunk,
} from '@suite-common/token-definitions';
import {
    type InitStakeDataThunkState,
    type PeriodicFetchFiatRatesThunkDeps,
    type PeriodicFetchFiatRatesThunkState,
    initStakeDataThunk,
    periodicFetchFiatRatesThunk,
    selectBaseCurrency,
} from '@suite-common/wallet-core';
import {
    type WalletConnectInitThunkDeps,
    type WalletConnectInitThunkState,
    walletConnectInitThunk,
} from '@suite-common/walletconnect';
import { createThunk } from '@trezor/redux-utils';

import { APP_INIT_ACTION_PREFIX } from './appInitConstants';
import {
    type ConnectAndBlockchainInitThunkDeps,
    type ConnectAndBlockchainInitThunkState,
    connectAndBlockchainInitThunk,
} from './connectAndBlockchainInitThunk';

export type PostOnboardingInitThunkState = MessageSystemRootState &
    ConnectAndBlockchainInitThunkState &
    InitTokenDefinitionsThunkState &
    InitStakeDataThunkState &
    PeriodicFetchFiatRatesThunkState &
    WalletConnectInitThunkState;

export type PostOnboardingInitThunkDeps = ConnectAndBlockchainInitThunkDeps &
    InitTokenDefinitionsThunkDeps &
    PeriodicFetchFiatRatesThunkDeps &
    WalletConnectInitThunkDeps;

export const postOnboardingInitThunk = createThunk<
    void,
    void,
    { state: PostOnboardingInitThunkState; extra: PostOnboardingInitThunkDeps }
>(`${APP_INIT_ACTION_PREFIX}/postOnboardingInitThunk`, async (_, { dispatch, getState }) => {
    // Do not initialize Connect or related services when message-system has an
    // app-wide killswitch.
    const activeKillswitchMessage = selectActiveKillswitchMessage(getState());
    if (activeKillswitchMessage) return;

    await dispatch(connectAndBlockchainInitThunk());

    // These do not depend on Connect, so they start even when its initialization fails.
    dispatch(periodicCheckTokenDefinitionsThunk());
    dispatch(initStakeDataThunk());
    dispatch(
        periodicFetchFiatRatesThunk({
            rateType: 'current',
            localCurrency: selectBaseCurrency(getState()),
        }),
    );

    dispatch(walletConnectInitThunk());
});
