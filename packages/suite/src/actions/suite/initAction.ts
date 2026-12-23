import { type UnknownAction } from '@reduxjs/toolkit';
import { type ThunkDispatch } from 'redux-thunk';

import { type DesktopApiDep } from '@suite/desktop-app-api';
import { type FlagsRootState, selectFlags, setFlag } from '@suite/flags';
import { type MetadataRootState, metadataLabelingActions } from '@suite/metadata';
import { openModal } from '@suite/modal';
import {
    type GotoThunkDeps,
    type GotoThunkState,
    gotoThunk,
    initialRedirectionThunk,
    routerInitThunk,
    selectRouteName,
} from '@suite/router';
import {
    type SuiteSettingsRootState,
    selectEarnStakingWorkerBaseUrl,
    selectEarnYieldWorkerBaseUrl,
    selectLanguage,
    suiteSettingsActions,
} from '@suite/settings';
import {
    SuiteLifecycleMark,
    type SuiteLifecycleRootState,
    markSuiteLifecycle,
    onSuiteInit,
    onSuiteReady,
    selectIsSuiteOnline,
    selectSuiteLifecycleStatus,
    setConnectInitError,
    setStorageCorrupted,
} from '@suite/suite-lifecycle';
import * as trezorConnectActions from '@suite-common/connect-init';
import { type ConnectInitThunkDeps, type ConnectInitThunkState } from '@suite-common/connect-init';
import { type DeviceRootState } from '@suite-common/device';
import { earnYieldWorkerBaseUrl } from '@suite-common/earn-stablecoin-api';
import { earnStakingWorkerBaseUrl } from '@suite-common/earn-staking-api';
import {
    type MessageSystemRootState,
    initMessageSystemThunk,
    prepareCachedEnvData,
    selectActiveKillswitchMessage,
} from '@suite-common/message-system';
import {
    type InitPresenceDetectionThunkDeps,
    type InitPresenceDetectionThunkState,
    initPresenceDetectionThunk,
} from '@suite-common/regions';
import {
    type InitTokenDefinitionsThunkDeps,
    type InitTokenDefinitionsThunkState,
    periodicCheckTokenDefinitionsThunk,
} from '@suite-common/token-definitions';
import {
    type ConfigureBlockchainThunkDeps,
    type ConnectAccountBackendsThunkDeps,
    type ConnectAccountBackendsThunkState,
    type PeriodicFetchFiatRatesThunkDeps,
    type PeriodicFetchFiatRatesThunkState,
    type UpdateMissingTxFiatRatesThunkState,
    type WalletSettingsRootState,
    configureBlockchainThunk,
    connectAccountBackendsThunk,
    initDevicesThunk,
    periodicFetchFiatRatesThunk,
    selectBaseCurrency,
    transactionsActions,
    updateMissingTxFiatRatesThunk,
} from '@suite-common/wallet-core';
import {
    type WalletConnectInitThunkDeps,
    type WalletConnectInitThunkState,
} from '@suite-common/walletconnect';
import * as walletConnectActions from '@suite-common/walletconnect';
import { isDesktop } from '@trezor/env-utils';
import { type WithServices } from '@trezor/redux-utils';
import { resolveAfter } from '@trezor/utils';

import * as bioAuthThunks from '#src/actions/suite/bioAuthThunks';
import { BACKENDS_INIT_TIMEOUT_MS, BACKENDS_POLL_INTERVAL_MS } from '#src/constants/suite/backends';
import {
    selectHasConnectedNetworkBackend,
    selectUnreachableCustomBackendSymbol,
} from '#src/selectors/suite/backendSelectors';
import { type LoadStoredTransactionsDep } from '#src/storage/createLoadStoredTransactions';

export type InitThunkState = ConnectInitThunkState &
    DeviceRootState &
    FlagsRootState &
    GotoThunkState &
    ConnectAccountBackendsThunkState &
    InitTokenDefinitionsThunkState &
    MessageSystemRootState &
    MetadataRootState &
    PeriodicFetchFiatRatesThunkState &
    InitPresenceDetectionThunkState &
    SuiteLifecycleRootState &
    SuiteSettingsRootState &
    UpdateMissingTxFiatRatesThunkState &
    WalletConnectInitThunkState &
    WalletSettingsRootState;

type InitThunkDeps = ConfigureBlockchainThunkDeps &
    ConnectInitThunkDeps &
    GotoThunkDeps &
    ConnectAccountBackendsThunkDeps &
    InitTokenDefinitionsThunkDeps &
    PeriodicFetchFiatRatesThunkDeps &
    WalletConnectInitThunkDeps &
    InitPresenceDetectionThunkDeps &
    WithServices<InitThunkDesktopApiDep & LoadStoredTransactionsDep>;

export type InitThunkDesktopApiDep = DesktopApiDep<
    | 'setAutomaticUpdateEnabled'
    | 'getBioAuthSettings'
    | 'getBioAuthStatus'
    | 'isBioAuthAvailable'
    | 'on'
>;

export const initThunk =
    () =>
    async (
        dispatch: ThunkDispatch<InitThunkState, InitThunkDeps, UnknownAction>,
        getState: () => InitThunkState,
        extra: InitThunkDeps,
    ) => {
        const status = selectSuiteLifecycleStatus(getState());
        const language = selectLanguage(getState());
        const localCurrency = selectBaseCurrency(getState());
        const { enableAutoupdateOnNextRun } = selectFlags(getState());

        if (status !== 'initial') return;

        dispatch(onSuiteInit());
        markSuiteLifecycle(SuiteLifecycleMark.Init);

        // A long history takes a while to load, so it loads during the steps that do not need it.
        const loadingTransactions = extra.services.loadStoredTransactions();
        // The error is handled below, but a killswitch ends startup before that.
        loadingTransactions.catch(() => {});

        // Apply the earn worker base URLs from debug settings (or the defaults for this build).
        earnYieldWorkerBaseUrl.set(selectEarnYieldWorkerBaseUrl(getState()));
        earnStakingWorkerBaseUrl.set(selectEarnStakingWorkerBaseUrl(getState()));

        await dispatch(initDevicesThunk());

        /**
         * ----------------------------------------------
         * Right after storage is loaded, we might start:
         * ----------------------------------------------
         *
         * Todo: This is good place to be refactored into separate functions.
         *       Those number-comments are very strong indicator that this code
         *       has many responsibilities and should be split into smaller parts.
         */

        // 2. fetching locales
        dispatch(suiteSettingsActions.setLanguage(language));

        // 3. fetch message system config
        await prepareCachedEnvData();
        await dispatch(initMessageSystemThunk());
        void dispatch(initPresenceDetectionThunk());

        // 4. turn on auto updates if needed
        if (isDesktop() && enableAutoupdateOnNextRun) {
            dispatch(setFlag({ key: 'enableAutoupdateOnNextRun', value: false }));
            extra.services.desktopApi.setAutomaticUpdateEnabled(true);
        }

        // 5. redirecting user into welcome screen (if needed)
        dispatch(initialRedirectionThunk());

        // Do not initialize Connect or anything else related to it, if there is an app-wide killswitch via message-system.
        const activeKillswitchMessage = selectActiveKillswitchMessage(getState());
        if (activeKillswitchMessage) return;

        // Has to come before Connect and the backends, which start syncing accounts.
        // A sync compares with the state and rewrites the storage from it. Without the stored
        // transactions there, it would announce old ones as new and delete the rest.
        try {
            dispatch(transactionsActions.restoreTransactions(await loadingTransactions));
        } catch (error) {
            console.error(error); // Report the error to sentry instead of silently failing
            dispatch(setStorageCorrupted(error.message));

            return;
        }

        // 6. init connect (could throw an error, then the error is caught in <ErrorBoundary /> in Main.tsx.
        try {
            // it is necessary to unwrap the result here because init calls async thunk from redux-toolkit which is always resolved
            // see more details here: https://redux-toolkit.js.org/api/createAsyncThunk#unwrapping-result-actions
            await dispatch(trezorConnectActions.connectInitThunk()).unwrap();
        } catch (err) {
            dispatch(setConnectInitError(err.message));

            return;
        }

        // 7. init backends
        const initBackends = async () => {
            await dispatch(configureBlockchainThunk()).unwrap();
            await dispatch(connectAccountBackendsThunk()).unwrap();
        };
        const backendsInitialized = initBackends().catch(err => console.error(err));

        // Blockbook rates go through the backend connection, so they wait for the custom backends to be set.
        const initRates = async () => {
            // 8. fetch token definitions (has to be fetched before fiat rates)
            await dispatch(periodicCheckTokenDefinitionsThunk());

            // 9. init periodic fetching of fiat rates
            await dispatch(
                periodicFetchFiatRatesThunk({
                    rateType: 'current',
                    localCurrency,
                }),
            );
            await dispatch(
                periodicFetchFiatRatesThunk({
                    rateType: 'lastWeek',
                    localCurrency,
                }),
            );

            // 10. fetch rates for transactions with missing rates
            await dispatch(updateMissingTxFiatRatesThunk({ localCurrency }));
        };

        // A connected network means the custom backends are already set; past the timeout, wait for them anyway.
        const waitForConnectedNetwork = async (signal: AbortSignal) => {
            while (!signal.aborted && !selectHasConnectedNetworkBackend(getState())) {
                await resolveAfter(BACKENDS_POLL_INTERVAL_MS, signal).catch(() => {});
            }
            if (!selectHasConnectedNetworkBackend(getState())) await backendsInitialized;
        };

        // One working network is enough to use Suite; the others keep connecting in the background.
        // When none works, the timeout still lets the user reach settings to fix the backend.
        const backendsAbort = new AbortController();
        await Promise.race([
            Promise.race([backendsInitialized, waitForConnectedNetwork(backendsAbort.signal)]).then(
                initRates,
            ),
            resolveAfter(BACKENDS_INIT_TIMEOUT_MS, backendsAbort.signal).catch(() => {}),
        ]);
        backendsAbort.abort();

        // 11. dispatch initial location change
        dispatch(routerInitThunk());

        // offline, the custom backend is not the problem
        const unreachableCustomBackendSymbol =
            selectIsSuiteOnline(getState()) && !selectHasConnectedNetworkBackend(getState())
                ? selectUnreachableCustomBackendSymbol(getState())
                : undefined;
        if (unreachableCustomBackendSymbol) {
            await dispatch(gotoThunk({ routeName: 'settings-coins' }));
            // a router lock keeps the user where they are, so do not open the modal over it
            if (selectRouteName(getState()) === 'settings-coins') {
                dispatch(
                    openModal({
                        type: 'advanced-coin-settings',
                        symbol: unreachableCustomBackendSymbol,
                    }),
                );
            }
        }

        // 12. fetch metadata. metadata is not saved together with other data in storage.
        // historically it was saved in indexedDB together with devices and accounts and we did not need to load them
        // immediately after suite start.
        dispatch(metadataLabelingActions.fetchAndSaveMetadataForAllDevicesThunk());

        // 13. init wallet connect
        dispatch(walletConnectActions.walletConnectInitThunk());
        // 14. bio auth
        if (isDesktop()) {
            dispatch(bioAuthThunks.initBioAuthThunk());
        }
        // 15. backend connected, suite is ready to use
        dispatch(onSuiteReady());
        markSuiteLifecycle(SuiteLifecycleMark.Ready);
    };
