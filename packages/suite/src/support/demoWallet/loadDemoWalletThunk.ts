import { type DesktopBluetoothDevice } from '@suite/bluetooth';
import { type WithBluetoothState, selectKnownDevices } from '@suite-common/bluetooth';
import {
    type DeviceRootState,
    selectDeviceByStaticSessionId,
    selectDeviceThunk,
} from '@suite-common/device';
import {
    type PersistentDeviceDataRootState,
    selectPersistentDeviceData,
} from '@suite-common/persistent-device-data';
import { suiteSyncDataActions } from '@suite-common/suite-sync';
import { type ThpRootState, selectThpCredentials } from '@suite-common/thp';
import {
    DefinitionType,
    type InitTokenDefinitionsThunkDeps,
    type InitTokenDefinitionsThunkState,
    getTokenDefinitionThunk,
    initTokenDefinitionsThunk,
    selectCoinDefinitions,
} from '@suite-common/token-definitions';
import {
    type FetchFiatRatesThunkState,
    type WalletSettingsRootState,
    fetchAllTransactionsForAccountThunk,
    fetchFiatRatesThunk,
    selectBaseCurrency,
    selectWalletSettings,
} from '@suite-common/wallet-core';
import { parseStaticSessionId } from '@trezor/device-utils';
import { createThunk } from '@trezor/redux-utils';

import { storageLoad } from '#src/actions/suite/storageLifecycleActions';

import { createDemoWallet } from './createDemoWallet';
import { createDemoWalletStoragePayload } from './createDemoWalletStoragePayload';
import { createLargeDemoWallet, getLargeDemoWalletTokenContracts } from './createLargeDemoWallet';
import { DEMO_WALLET_STATIC_SESSION_ID } from './demoWalletDevice';

const DEMO_WALLET_MODULE_PREFIX = '@suite/demo-wallet';

export type LoadDemoWalletThunkState = DeviceRootState &
    WalletSettingsRootState &
    ThpRootState &
    WithBluetoothState<DesktopBluetoothDevice> &
    PersistentDeviceDataRootState &
    InitTokenDefinitionsThunkState &
    FetchFiatRatesThunkState;

export type LoadDemoWalletThunkDeps = InitTokenDefinitionsThunkDeps;

export type LoadDemoWalletThunkParams = {
    /** The large wallet has far more accounts and assets than anyone's, for trying the app out. */
    size: 'standard' | 'large';
};

/**
 * Replaces the wallets in memory with the demo wallet and selects it. Nothing is written to the
 * database, so reloading the app brings the stored wallets back.
 *
 * The demo accounts are kept out of the backends by their descriptors, which no backend can
 * parse: an account sync returns at its first failed request, before it touches the account or
 * its transactions, and a subscription to them is refused.
 */
export const loadDemoWalletThunk = createThunk<
    void,
    LoadDemoWalletThunkParams | undefined,
    { state: LoadDemoWalletThunkState; extra: LoadDemoWalletThunkDeps }
>(`${DEMO_WALLET_MODULE_PREFIX}/load`, async (params, { dispatch, getState, requestId }) => {
    const isLarge = params?.size === 'large';
    const demoWallet = isLarge ? createLargeDemoWallet() : createDemoWallet();

    dispatch(
        storageLoad(
            createDemoWalletStoragePayload({
                demoWallet,
                walletSettings: selectWalletSettings(getState()),
                sessionSlices: {
                    thp: { credentials: selectThpCredentials(getState()) },
                    bluetooth: {
                        knownDevices: selectKnownDevices<DesktopBluetoothDevice>(getState()),
                    },
                    persistentDeviceData: selectPersistentDeviceData(getState()),
                },
            }),
        ),
    );

    // A history counts as complete only once a walk through it has finished, and the transaction
    // lists fetch from the backend until then. This has to be in place before the wallet is
    // selected and its lists render.
    demoWallet.accounts.forEach(({ account }) => {
        dispatch(
            fetchAllTransactionsForAccountThunk.fulfilled([], requestId, {
                accountKey: account.key,
            }),
        );
    });

    // The copy of the Suite Sync labels the rows read. Nothing is written to Suite Sync itself,
    // and the labels show only while labelling with Suite Sync is switched on.
    dispatch(
        suiteSyncDataActions.upsertManyOutputs({
            walletDescriptor: parseStaticSessionId(DEMO_WALLET_STATIC_SESSION_ID).walletDescriptor,
            outputs: demoWallet.outputLabels,
        }),
    );

    const device = selectDeviceByStaticSessionId(getState(), DEMO_WALLET_STATIC_SESSION_ID);

    if (device) {
        dispatch(selectDeviceThunk({ device }));
    }

    // Both would follow on their own within minutes; without them the tokens of the networks that
    // were just enabled stay unknown and the balances have no fiat value until then. The token
    // rates are only fetched for known tokens, hence the order.
    await dispatch(initTokenDefinitionsThunk());

    if (isLarge) {
        // No token list knows the made-up tokens of the large wallet, and Suite lists only tokens
        // it knows. They are added to what was loaded for each network, in memory only.
        getLargeDemoWalletTokenContracts().forEach((contracts, symbol) => {
            const known = selectCoinDefinitions(getState(), symbol)?.data ?? [];

            dispatch(
                getTokenDefinitionThunk.fulfilled([...known, ...contracts], requestId, {
                    symbol,
                    type: DefinitionType.COIN,
                }),
            );
        });
    }

    const localCurrency = selectBaseCurrency(getState());

    dispatch(fetchFiatRatesThunk({ rateType: 'current', localCurrency }));
    dispatch(fetchFiatRatesThunk({ rateType: 'lastWeek', localCurrency }));
});
