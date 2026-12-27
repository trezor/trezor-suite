import type { DeviceRootState } from '@suite-common/device';
import {
    type StakingPositionWarningCode,
    getStakingPositionAmount,
    hasStakingPositionWarning,
    isStakingPositionActive,
} from '@suite-common/earn-staking-common';
import { type NetworksRootState, selectSupportedNetworkSymbols } from '@suite-common/networks';
import {
    type AccountsRootState,
    selectAccountByKey,
    selectVisibleDeviceAccounts,
} from '@suite-common/wallet-core';
import type { Account } from '@suite-common/wallet-types';
import { isPositiveBalance, sortByCoin } from '@suite-common/wallet-utils';
import type { NetworkSymbol } from '@trezor/network-module-types';
import {
    createWeakMapSelector,
    returnStableArrayIfEmpty,
    weakMapMemoize,
} from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import {
    type StakingPositionEntry,
    selectCountedStakingPositionEntriesByAccount,
} from './stakingAccountSelectors';
import type { StakingRootState } from './stakingReducer';

export type StakingDeviceRootState = StakingRootState &
    AccountsRootState &
    DeviceRootState &
    NetworksRootState;

const createStableAccounts = weakMapMemoize((...accounts: Account[]) => accounts);

const createStableEntries = weakMapMemoize((...entries: StakingPositionEntry[]) => entries);

const createStableSymbols = weakMapMemoize((...symbols: NetworkSymbol[]) => symbols);

const selectState = (state: StakingDeviceRootState) => state;

const selectNetworkSymbolParam = (_state: StakingDeviceRootState, networkSymbol: NetworkSymbol) =>
    networkSymbol;

// Every device selector below reads the selected device state, so one wallet: a passphrase wallet
// is a device instance of its own, as for selectDeviceAccounts in wallet-core.
const selectDeviceAccountsInNetworkOrder = createWeakMapSelector(
    [selectVisibleDeviceAccounts, selectSupportedNetworkSymbols],
    (accounts, supportedNetworkSymbols): readonly Account[] =>
        returnStableArrayIfEmpty(
            createStableAccounts(...sortByCoin(accounts, supportedNetworkSymbols)),
        ),
);

const selectDeviceCountedStakingPositionEntries = createWeakMapSelector(
    [selectState, selectDeviceAccountsInNetworkOrder],
    (state, accounts): readonly StakingPositionEntry[] =>
        returnStableArrayIfEmpty(
            createStableEntries(
                ...accounts.flatMap(account =>
                    selectCountedStakingPositionEntriesByAccount(state, account.key),
                ),
            ),
        ),
);

// The funded entries make the Earn list; the active ones, which a registered key with an empty
// balance still is, decide whether a network has staking at all.
export const selectDeviceStakingPositionEntries = createWeakMapSelector(
    [selectDeviceCountedStakingPositionEntries],
    (entries): readonly StakingPositionEntry[] =>
        returnStableArrayIfEmpty(
            createStableEntries(
                ...entries.filter(({ position }) =>
                    new BigNumber(getStakingPositionAmount(position)).gt(0),
                ),
            ),
        ),
);

export const selectDeviceActiveStakingPositionEntries = createWeakMapSelector(
    [selectDeviceCountedStakingPositionEntries],
    (entries): readonly StakingPositionEntry[] =>
        returnStableArrayIfEmpty(
            createStableEntries(
                ...entries.filter(({ position }) => isStakingPositionActive(position)),
            ),
        ),
);

export const selectDeviceActiveStakingPositionEntriesBySymbol = createWeakMapSelector(
    [selectDeviceActiveStakingPositionEntries, selectNetworkSymbolParam],
    (entries, networkSymbol): readonly StakingPositionEntry[] =>
        returnStableArrayIfEmpty(
            createStableEntries(
                ...entries.filter(({ descriptor }) => descriptor.networkSymbol === networkSymbol),
            ),
        ),
);

export const selectDeviceStakingSymbols = createWeakMapSelector(
    [selectDeviceStakingPositionEntries],
    (entries): readonly NetworkSymbol[] =>
        returnStableArrayIfEmpty(
            createStableSymbols(
                ...new Set(entries.map(({ descriptor }) => descriptor.networkSymbol)),
            ),
        ),
);

export const selectDeviceStakingPositionsCount = (state: StakingDeviceRootState): number =>
    selectDeviceStakingPositionEntries(state).length;

const selectWarningCodeParam = (
    _state: StakingDeviceRootState,
    code: StakingPositionWarningCode,
): StakingPositionWarningCode => code;

// The funded entries with the warning whose account holds a spendable balance: a banner that
// shows a warning asks for a transaction, which a position that holds rewards alone cannot pay
// for, so the legacy desktop banner wanted an available balance.
export const selectDeviceStakingEntriesByWarning = createWeakMapSelector(
    [selectState, selectDeviceStakingPositionEntries, selectWarningCodeParam],
    (state, entries, code): readonly StakingPositionEntry[] =>
        returnStableArrayIfEmpty(
            createStableEntries(
                ...entries.filter(
                    ({ accountKey, position }) =>
                        hasStakingPositionWarning(position, code) &&
                        isPositiveBalance(
                            selectAccountByKey(state, accountKey)?.availableBalance ?? '0',
                        ),
                ),
            ),
        ),
);

export const selectDeviceStakingEntryByWarning = (
    state: StakingDeviceRootState,
    code: StakingPositionWarningCode,
): StakingPositionEntry | null => selectDeviceStakingEntriesByWarning(state, code)[0] ?? null;

export type OutdatedStakingProviderExtent = 'all' | 'some' | 'none';

const isEntryOfAsset = (
    { descriptor: { networkSymbol: entrySymbol, asset } }: StakingPositionEntry,
    networkSymbol: NetworkSymbol,
    contractAddress?: string,
) =>
    entrySymbol === networkSymbol &&
    (asset.kind === 'native' ? contractAddress === undefined : asset.contract === contractAddress);

export const selectOutdatedStakingProviderExtent = (
    state: StakingDeviceRootState,
    networkSymbol: NetworkSymbol,
    contractAddress?: string,
): OutdatedStakingProviderExtent => {
    let hasOutdated = false;
    let hasHealthy = false;

    for (const entry of selectDeviceStakingPositionEntries(state)) {
        if (!isEntryOfAsset(entry, networkSymbol, contractAddress)) {
            continue;
        }

        if (hasStakingPositionWarning(entry.position, 'outdated-provider')) {
            hasOutdated = true;
        } else {
            hasHealthy = true;
        }

        if (hasOutdated && hasHealthy) {
            return 'some';
        }
    }

    return hasOutdated ? 'all' : 'none';
};

export const selectHasOutdatedStakingProvider = (
    state: StakingDeviceRootState,
    networkSymbol: NetworkSymbol,
    contractAddress?: string,
): boolean => selectOutdatedStakingProviderExtent(state, networkSymbol, contractAddress) !== 'none';
