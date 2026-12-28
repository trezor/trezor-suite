import { type SuiteLifecycleRootState, selectIsSuiteOnline } from '@suite/suite-lifecycle';
import { type DeviceRootState, selectSelectedDevice } from '@suite-common/device';
import {
    type BlockchainRootState,
    selectBlockchainState,
    selectHasRunningDiscovery,
} from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';
import { typedObjectKeys } from '@trezor/utils';

import {
    type DiscoveryOverallStatusState,
    selectHasDiscoveryFailed,
} from '#src/utils/wallet/selectDiscoveryOverallStatus';

import {
    type DeviceReadinessInput,
    type DiscoveryPhase,
    type WalletStatus,
    getWalletStatus,
    isNetworkDown,
} from './walletStatus';
import {
    type MultichainAccountsRootState,
    selectMultichainAccounts,
} from '../multichainAccounts/multichainAccountSelectors';

export type WalletStatusRootState = BlockchainRootState &
    DeviceRootState &
    DiscoveryOverallStatusState &
    MultichainAccountsRootState &
    SuiteLifecycleRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<WalletStatusRootState>();

const selectDeviceReadinessInput = createMemoizedSelector(
    [selectSelectedDevice],
    (device): DeviceReadinessInput | undefined =>
        device === undefined
            ? undefined
            : {
                  isConnected: device.connected === true,
                  isAvailable: device.available === true,
                  isAcquired: device.type === 'acquired',
                  isInNormalMode: device.mode === undefined || device.mode === 'normal',
                  isUnlocked: device.features?.unlocked ?? undefined,
              },
);

/** Every network whose backend reported an error or is reconnecting. */
export const selectDownNetworkSymbols = createMemoizedSelector(
    [selectBlockchainState],
    (blockchain): NetworkSymbol[] =>
        returnStableArrayIfEmpty(
            typedObjectKeys(blockchain).filter(networkSymbol => {
                const connection = blockchain[networkSymbol];

                return connection !== undefined && isNetworkDown(connection);
            }),
        ),
);

export const selectIsNetworkDown = (
    state: WalletStatusRootState,
    networkSymbol: NetworkSymbol,
): boolean => selectIsSuiteOnline(state) && selectDownNetworkSymbols(state).includes(networkSymbol);

const selectDiscoveryPhase = (state: WalletStatusRootState): DiscoveryPhase => {
    if (selectHasRunningDiscovery(state)) {
        return 'running';
    }

    return selectHasDiscoveryFailed(state) ? 'failed' : 'done';
};

/** The status of the selected wallet as a whole: every listed account counts. */
export const selectWalletStatus = createMemoizedSelector(
    [
        selectIsSuiteOnline,
        selectDiscoveryPhase,
        selectDeviceReadinessInput,
        selectDownNetworkSymbols,
        selectMultichainAccounts,
    ],
    (isOnline, discoveryPhase, device, downNetworkSymbols, accounts): WalletStatus =>
        getWalletStatus({
            isOnline,
            discoveryPhase,
            device,
            downNetworkSymbols,
            networkSymbols: [...new Set(accounts.flatMap(({ networkSymbols }) => networkSymbols))],
            assets: accounts.flatMap(({ assets }) => assets),
        }),
);
