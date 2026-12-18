import {
    type ConnectInitThunkDeps,
    type ConnectInitThunkState,
    connectInitThunk,
} from '@suite-common/connect-init';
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
    type ConnectAccountBackendsThunkDeps,
    type ConnectAccountBackendsThunkState,
    type PeriodicFetchFiatRatesThunkDeps,
    type PeriodicFetchFiatRatesThunkState,
    connectAccountBackendsThunk,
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

export type PostOnboardingInitThunkState = MessageSystemRootState &
    ConnectInitThunkState &
    ConnectAccountBackendsThunkState &
    InitTokenDefinitionsThunkState &
    PeriodicFetchFiatRatesThunkState &
    WalletConnectInitThunkState;

export type PostOnboardingInitThunkDeps = ConnectInitThunkDeps &
    ConnectAccountBackendsThunkDeps &
    InitTokenDefinitionsThunkDeps &
    PeriodicFetchFiatRatesThunkDeps &
    WalletConnectInitThunkDeps;

export const postOnboardingInitThunk = createThunk<
    void,
    void,
    { state: PostOnboardingInitThunkState; extra: PostOnboardingInitThunkDeps }
>(`${APP_INIT_ACTION_PREFIX}/postOnboardingInitThunk`, async (_, { dispatch, getState }) => {
    // Do not initialize Connect or related services when message-system has an app-wide killswitch.
    const activeKillswitchMessage = selectActiveKillswitchMessage(getState());
    if (activeKillswitchMessage) return;

    // The backends are configured before the app renders, so nothing here waits for Connect.
    const connectInit = dispatch(connectInitThunk());
    const accountBackends = dispatch(connectAccountBackendsThunk());

    dispatch(periodicCheckTokenDefinitionsThunk());
    dispatch(
        periodicFetchFiatRatesThunk({
            rateType: 'current',
            localCurrency: selectBaseCurrency(getState()),
        }),
    );

    dispatch(walletConnectInitThunk());

    const [connectResult, accountBackendsResult] = await Promise.all([
        connectInit,
        accountBackends,
    ]);

    if (connectInitThunk.rejected.match(connectResult)) {
        // connectInitThunk formats the error as `code: message`, which carries no wallet data.
        console.error(`Connect init error: ${connectResult.error.message}`);
    }

    if (connectAccountBackendsThunk.rejected.match(accountBackendsResult)) {
        // The error can carry backend URLs, so only the reason goes to Sentry.
        console.error('Account backends connection failed');
    }
});
