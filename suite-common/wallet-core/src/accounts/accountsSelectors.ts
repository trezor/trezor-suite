import { A, F, G, pipe } from '@mobily/ts-belt';

import {
    type DeviceRootState,
    selectDeviceByKey,
    selectDeviceKeyByStaticSessionId,
} from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { type AccountType, isNetworkWithTokens } from '@suite-common/wallet-config';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { isTestnet, isUtxoBased } from '@suite-common/wallet-utils';
import { type DeviceState, type StaticSessionId } from '@trezor/connect';
import type { Bip43Path } from '@trezor/crypto-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';

import { getFormattedAccountType, getFormattedAccountTypeWithDefault } from './accountsConstants';
import { type AccountsRootState } from './accountsReducer';

const createMemoizedSelector = createWeakMapSelector.withTypes<
    AccountsRootState & DeviceRootState
>();

const EMPTY_STABLE_ACCOUNTS_ARRAY: Account[] = [];

export const selectAccounts = (state: AccountsRootState) => state.wallet.accounts;

export const getAccountsByDeviceState = (
    accounts: Account[],
    deviceState: StaticSessionId | DeviceState,
) =>
    accounts.filter(account =>
        typeof deviceState === 'string'
            ? account.deviceState === deviceState
            : account.deviceState === deviceState.staticSessionId,
    );

export const selectAccountsByDeviceState = createMemoizedSelector(
    [
        selectAccounts,
        (_state: AccountsRootState, deviceState: StaticSessionId | DeviceState | undefined) =>
            deviceState,
    ],
    (accounts, deviceState) =>
        deviceState
            ? pipe(getAccountsByDeviceState(accounts, deviceState), returnStableArrayIfEmpty)
            : EMPTY_STABLE_ACCOUNTS_ARRAY,
);

export const selectAccountsByDeviceStateAndNetworkSymbol = createMemoizedSelector(
    [
        selectAccountsByDeviceState,
        (
            _state: AccountsRootState & DeviceRootState,
            _deviceState: StaticSessionId | DeviceState | undefined,
            networkSymbol: NetworkSymbol | undefined,
        ) => networkSymbol,
    ],
    (accounts, networkSymbol) =>
        pipe(
            accounts,
            A.filter(account => account.symbol === networkSymbol),
            returnStableArrayIfEmpty,
        ),
);

export const selectDeviceAccounts = createMemoizedSelector(
    [selectAccounts, selectDeviceByKey],
    (accounts, device) => {
        if (!device?.state?.staticSessionId) return EMPTY_STABLE_ACCOUNTS_ARRAY;

        return pipe(getAccountsByDeviceState(accounts, device.state), returnStableArrayIfEmpty);
    },
);

export const selectVisibleDeviceAccounts = createMemoizedSelector(
    [selectDeviceAccounts],
    accounts =>
        pipe(
            accounts,
            // all non-empty accounts are also made visible by discoveryThunks, so need to filter by !account.empty
            A.filter(account => account.visible),
            returnStableArrayIfEmpty,
        ),
);

export const selectVisibleDeviceAccountsMap = createMemoizedSelector(
    [selectVisibleDeviceAccounts],
    accounts =>
        accounts.reduce(
            (map, account) => map.set(account.key, account),
            new Map<string, Account>(),
        ),
);

export const selectDeviceAccountsForNetworkSymbolAndAccountType = createMemoizedSelector(
    [
        (
            state: AccountsRootState & DeviceRootState,
            _symbol: NetworkSymbol | undefined,
            _accountType: AccountType | undefined,
            deviceKey: DeviceKey | undefined,
        ) => selectDeviceAccounts(state, deviceKey),
        (_state: AccountsRootState & DeviceRootState, symbol: NetworkSymbol | undefined) => symbol,
        (
            _state: AccountsRootState & DeviceRootState,
            _symbol: NetworkSymbol | undefined,
            accountType: AccountType | undefined,
        ) => accountType,
    ],
    (accounts, symbol, accountType) => {
        if (!symbol || !accountType) return EMPTY_STABLE_ACCOUNTS_ARRAY;

        return pipe(
            accounts,
            A.filter(account => account.symbol === symbol && account.accountType === accountType),
            returnStableArrayIfEmpty,
        );
    },
);

export const selectDeviceAccountForNetworkSymbolAndAccountTypeWithIndex = createMemoizedSelector(
    [
        (
            state: AccountsRootState & DeviceRootState,
            symbol: NetworkSymbol | undefined,
            accountType: AccountType | undefined,
            _accountIndex: number | undefined,
            deviceKey: DeviceKey | undefined,
        ) =>
            selectDeviceAccountsForNetworkSymbolAndAccountType(
                state,
                symbol,
                accountType,
                deviceKey,
            ),
        (
            _state: AccountsRootState & DeviceRootState,
            _symbol: NetworkSymbol | undefined,
            _accountType: AccountType | undefined,
            accountIndex: number | undefined,
        ) => accountIndex,
    ],
    (accounts, accountIndex) => {
        if (accountIndex === undefined || accountIndex < 0) return undefined;

        return accounts.find(account => account.index === accountIndex);
    },
);

export const selectDeviceAccountKeyForNetworkSymbolAndAccountTypeWithIndex = createMemoizedSelector(
    [selectDeviceAccountForNetworkSymbolAndAccountTypeWithIndex],
    account => account?.key,
);

export const selectAccountByKey = createMemoizedSelector(
    [selectAccounts, (_state: AccountsRootState, accountKey?: AccountKey | null) => accountKey],
    (accounts, accountKey) => {
        if (!accountKey) return null;

        return accounts.find(account => account.key === accountKey) ?? null;
    },
);

// The key of the device entry of the wallet that owns the account, for callers that hold an account
// key and read the device of that account with the selectors that take a device key.
export const selectDeviceKeyByAccountKey = (
    state: AccountsRootState & DeviceRootState,
    accountKey: AccountKey | null | undefined,
): DeviceKey | undefined =>
    selectDeviceKeyByStaticSessionId(state, selectAccountByKey(state, accountKey)?.deviceState);

/** Whether the account's network has tokens at all; Bitcoin and the like do not. */
export const selectAreTokensSupportedByAccount = createMemoizedSelector(
    [selectAccountByKey],
    account => !!account && isNetworkWithTokens(account.symbol),
);

// CAUTION!: This selector does not work for XRP accounts! It should be used only for Bitcoin-like accounts.
// Ripple backend does not provide the total transaction count info.
// The property`account.history.total` is always equal to -1 for XRP accounts.
export const selectHasAccountTransactionHistory = createMemoizedSelector(
    [selectAccountByKey],
    account => !!account?.history.total,
);

export const selectDeviceAccountsByNetworkSymbol = createMemoizedSelector(
    [
        (
            state: AccountsRootState & DeviceRootState,
            _symbol: NetworkSymbol | null,
            deviceKey: DeviceKey | undefined,
        ) => selectDeviceAccounts(state, deviceKey),
        (_state: AccountsRootState & DeviceRootState, symbol: NetworkSymbol | null) => symbol,
    ],
    (accounts, symbol) => {
        if (G.isNull(symbol)) return EMPTY_STABLE_ACCOUNTS_ARRAY;

        return pipe(
            accounts,
            A.filter(account => account.symbol === symbol),
            returnStableArrayIfEmpty,
        );
    },
);

export const selectVisibleDeviceAccountsByNetworkSymbol = createMemoizedSelector(
    [selectDeviceAccountsByNetworkSymbol],
    accounts =>
        pipe(
            accounts,
            A.filter(account => account.visible),
            returnStableArrayIfEmpty,
        ),
);

export const selectVisibleNonEmptyDeviceAccountsByNetworkSymbol = createMemoizedSelector(
    [selectDeviceAccountsByNetworkSymbol],
    accounts =>
        pipe(
            accounts,
            A.filter(account => !account.empty || account.visible),
            returnStableArrayIfEmpty,
        ),
);

export const selectAllNetworkSymbolsOfVisibleAccounts = createMemoizedSelector(
    [selectAccounts],
    accounts =>
        pipe(
            accounts,
            A.filter(account => account.visible),
            A.map(account => account.symbol),
            A.uniq,
            F.toMutable,
        ),
);

export const selectAccountsByNetworkAndDeviceState = createMemoizedSelector(
    [
        selectAccounts,
        (_state: AccountsRootState, deviceState: StaticSessionId) => deviceState,
        (_state: AccountsRootState, _deviceState: StaticSessionId, symbol: NetworkSymbol) => symbol,
    ],
    (accounts, deviceState, symbol) =>
        pipe(
            accounts.filter(
                account => account.deviceState === deviceState && account.symbol === symbol,
            ),
            returnStableArrayIfEmpty,
        ),
);

export const selectAccountForNetworkSymbolAndPath = createMemoizedSelector(
    [
        (
            state: AccountsRootState & DeviceRootState,
            _networkSymbol: NetworkSymbol,
            _path: Bip43Path,
            deviceKey: DeviceKey | undefined,
        ) => selectDeviceAccounts(state, deviceKey),
        (_state: AccountsRootState, networkSymbol: NetworkSymbol) => networkSymbol,
        (_state: AccountsRootState, _networkSymbol: NetworkSymbol, path: Bip43Path) => path,
    ],
    (accounts, networkSymbol, path) =>
        accounts.find(account => path === account.path && networkSymbol === account.symbol) ?? null,
);

export const selectAccountNetworkSymbol = createMemoizedSelector(
    [selectAccountByKey],
    account => account?.symbol ?? null,
);

export const selectAccountDescriptor = createMemoizedSelector(
    [selectAccountByKey],
    account => account?.descriptor ?? null,
);

export const selectAccountDeviceState = createMemoizedSelector(
    [selectAccountByKey],
    account => account?.deviceState ?? null,
);

export const selectAccountNetworkType = createMemoizedSelector(
    [selectAccountByKey],
    account => account?.networkType ?? null,
);

export const selectAccountFormattedBalance = createMemoizedSelector(
    [selectAccountByKey],
    account => account?.formattedBalance ?? null,
);

export const selectFormattedAccountType = createMemoizedSelector([selectAccountByKey], account => {
    if (!account) return null;

    return getFormattedAccountType(account.networkType, account.accountType);
});

export const selectFormattedAccountTypeWithDefault = createMemoizedSelector(
    [selectAccountByKey],
    account => {
        if (!account) return null;

        return getFormattedAccountTypeWithDefault(account.networkType, account.accountType);
    },
);

export const selectIsAccountUtxoBased = createMemoizedSelector([selectAccountByKey], account =>
    account ? isUtxoBased(account) : false,
);

export const selectIsTestnetAccount = createMemoizedSelector([selectAccountByKey], account =>
    account ? isTestnet(account.symbol) : false,
);

export const selectDeviceAccountByDescriptorAndNetworkSymbol = createMemoizedSelector(
    [
        (
            state: AccountsRootState & DeviceRootState,
            _accountDescriptor: string | undefined,
            _symbol: NetworkSymbol | undefined,
            deviceKey: DeviceKey | undefined,
        ) => selectDeviceAccounts(state, deviceKey),
        (_state: AccountsRootState & DeviceRootState, accountDescriptor: string | undefined) =>
            accountDescriptor,
        (
            _state: AccountsRootState & DeviceRootState,
            _accountDescriptor: string | undefined,
            symbol: NetworkSymbol | undefined,
        ) => symbol,
    ],
    (accounts, accountDescriptor, symbol) => {
        if (!accountDescriptor || !symbol) return null;

        return (
            accounts.find(
                account => account.descriptor === accountDescriptor && account.symbol === symbol,
            ) ?? null
        );
    },
);

export const selectIsDeviceAccountless = createMemoizedSelector(
    [selectVisibleDeviceAccounts],
    accounts => accounts.length === 0,
);
