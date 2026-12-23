import { type PayloadAction, createSlice } from '@reduxjs/toolkit';

import {
    type DeviceRootState,
    deviceActions,
    selectDeviceStaticSessionId,
} from '@suite-common/device';
import { selectSupportedNetworkSymbols } from '@suite-common/networks';
import {
    type WalletCoreCompoundRootState,
    isEvmAccountNetwork,
    selectAllAccountsToList,
    selectEvmAccountsByKey,
    selectVisibleDeviceAccountsMap,
} from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { compareAccountsByCoin } from '@suite-common/wallet-utils';
import { type StaticSessionId } from '@trezor/connect';
import { createThunk, createWeakMapSelector } from '@trezor/redux-utils';

import { storageLoad } from '#src/actions/suite/storageLifecycleActions';
import {
    type AccountFolder,
    type AccountFolderLayout,
    type AccountFoldersState,
    type AccountReference,
    type AccountSort,
    type StoredAccountFolders,
} from '#src/types/wallet/accountFolders';

export type AccountFoldersRootState = { wallet: { accountFolders: AccountFoldersState } };

type UpdateAccountFoldersPayload = {
    deviceState: StaticSessionId;
    layout: StoredAccountFolders;
};

const initialState: AccountFoldersState = {};
const emptyLayout: StoredAccountFolders = { folders: [], looseAccounts: [], tipSeen: false };

const accountFoldersSlice = createSlice({
    name: '@suite/account-folders',
    initialState,
    reducers: {
        updateAccountFolders(
            state: AccountFoldersState,
            { payload }: PayloadAction<UpdateAccountFoldersPayload>,
        ) {
            state[payload.deviceState] = payload.layout;
        },
    },
    extraReducers: builder => {
        builder
            .addCase(storageLoad, (_, { payload }) => payload.accountFolders ?? initialState)
            .addCase(deviceActions.forgetDevice, (state, { payload }) => {
                const sessionId = payload.device.state?.staticSessionId;
                if (sessionId) delete state[sessionId];
            });
    },
});

export const accountFoldersReducer = accountFoldersSlice.reducer;
export const { updateAccountFolders } = accountFoldersSlice.actions;

export const selectStoredAccountFolders = (
    state: AccountFoldersRootState,
    sessionId: StaticSessionId,
) => state.wallet.accountFolders[sessionId];

type SelectedLayoutState = AccountFoldersRootState & DeviceRootState;
type LayoutState = AccountFoldersRootState & WalletCoreCompoundRootState;

const selectSelectedLayout = (state: SelectedLayoutState) => {
    const sessionId = selectDeviceStaticSessionId(state);

    return sessionId ? (selectStoredAccountFolders(state, sessionId) ?? emptyLayout) : emptyLayout;
};

export const selectAccountFoldersTipSeen = (state: SelectedLayoutState) =>
    selectSelectedLayout(state).tipSeen;

export const selectLooseAccountSort = (state: SelectedLayoutState): AccountSort =>
    selectSelectedLayout(state).looseSort ?? 'network';

// Discovery uses a temporary descriptor on failure. Match the same account after a retry.
export const getReferenceKey = ({ symbol, accountType, index }: AccountReference) =>
    `${symbol}:${accountType}:${index}`;

// Folders have one row per address. Balances, network actions and saved references need every member.
export const expandAccountKeys = (
    keys: readonly AccountKey[],
    groups: ReadonlyMap<AccountKey, readonly Account[]>,
) => {
    const expanded = new Set<AccountKey>();
    for (const key of keys) {
        if (expanded.has(key)) continue;
        const members = groups.get(key);
        if (members) {
            for (const member of members) expanded.add(member.key);
        } else {
            expanded.add(key);
        }
    }

    return [...expanded];
};

const selectLayout = createWeakMapSelector.withTypes<LayoutState>()(
    [
        selectDeviceStaticSessionId,
        selectSelectedLayout,
        selectAllAccountsToList,
        selectSupportedNetworkSymbols,
        selectLooseAccountSort,
        selectEvmAccountsByKey,
    ],
    (sessionId, layout, accounts, networks, looseSort, groups): AccountFolderLayout => {
        if (!sessionId) return { folders: [], looseAccountKeys: [], hiddenAccountKeys: [] };

        // Any previously saved member can place the address. Hidden takes precedence over folders.
        const byReference = new Map<string, Account>();
        const remaining = new Map<AccountKey, Account>();
        for (const account of accounts) {
            const row = groups.get(account.key)?.[0] ?? account;
            byReference.set(getReferenceKey(account), row);
            remaining.set(row.key, row);
        }
        const takeAccounts = (references: AccountReference[]) => {
            const members: Account[] = [];
            for (const reference of references) {
                const account = byReference.get(getReferenceKey(reference));
                if (account && remaining.delete(account.key)) members.push(account);
            }

            return members;
        };
        const toKeys = (members: Account[], sort?: AccountSort) => {
            if (sort === 'network') {
                members.sort((a, b) => {
                    if (a.symbol === b.symbol && a.index !== b.index) return a.index - b.index;

                    return compareAccountsByCoin(a, b, networks);
                });
            }

            return members.map(account => account.key);
        };

        const hiddenAccountKeys = toKeys(takeAccounts(layout.hiddenAccounts ?? []));
        const folders = layout.folders.map(({ accounts: refs, ...folder }) => ({
            ...folder,
            accountKeys: toKeys(takeAccounts(refs), folder.sort),
        }));
        const looseAccounts = takeAccounts(layout.looseAccounts);

        return {
            folders,
            hiddenAccountKeys,
            looseAccountKeys: toKeys([...looseAccounts, ...remaining.values()], looseSort),
        };
    },
);

export const selectAccountFolders = (state: LayoutState) => selectLayout(state).folders;
export const selectHiddenAccountKeys = (state: LayoutState) =>
    selectLayout(state).hiddenAccountKeys;
export const selectLooseAccountKeys = (state: LayoutState) => selectLayout(state).looseAccountKeys;

// Keep shortcuts stable while filtering or collapsing the list.
export const selectAccountsForShortcuts = createWeakMapSelector.withTypes<LayoutState>()(
    [selectAccountFolders, selectLooseAccountKeys, selectVisibleDeviceAccountsMap],
    (folders, looseKeys, accounts) => {
        const keys = folders.flatMap(folder => folder.accountKeys);

        return keys
            .concat(looseKeys)
            .map(key => accounts.get(key))
            .filter(account => account !== undefined);
    },
);

const toReference = ({ symbol, accountType, index }: Account): AccountReference => ({
    symbol,
    accountType,
    index,
});

const without = (references: AccountReference[], removed: ReadonlySet<string>) =>
    references.filter(reference => !removed.has(getReferenceKey(reference)));

const toReferenceKeys = (references: AccountReference[]) =>
    new Set(references.map(getReferenceKey));

const getLayoutEditor = (state: LayoutState) => {
    const accounts = new Map(selectAllAccountsToList(state).map(account => [account.key, account]));
    const available = new Set(Array.from(accounts.values(), getReferenceKey));
    const layout = selectSelectedLayout(state);
    const { looseAccountKeys } = selectLayout(state);
    const groups = selectEvmAccountsByKey(state);
    const saved = [
        ...layout.folders.flatMap(folder => folder.accounts),
        ...layout.looseAccounts,
        ...(layout.hiddenAccounts ?? []),
    ];

    // An EVM row stands for every network on its address, including the ones which are missing
    // or offline right now.
    const getReferences = (keys: AccountKey[]) =>
        keys.flatMap(key => {
            const account = accounts.get(key);
            if (!account) return [];

            const members = groups.get(key);
            if (!members) return [toReference(account)];

            const references = members.map(toReference);
            const ids = toReferenceKeys(references);
            const siblings = saved.filter(
                ({ symbol, accountType, index }) =>
                    accountType === account.accountType &&
                    index === account.index &&
                    isEvmAccountNetwork(symbol),
            );

            return [...references, ...without(siblings, ids)];
        });

    const savedLoose = toReferenceKeys(layout.looseAccounts);

    return {
        // Accounts which were never moved are shown at the end of the list, but not saved yet.
        layout: {
            ...layout,
            looseAccounts: [
                ...layout.looseAccounts,
                ...without(getReferences(looseAccountKeys), savedLoose),
            ],
        },
        getReferences,
        // Unavailable networks keep their slots while the visible accounts are reordered.
        reorder: (previous: AccountReference[], visible: AccountReference[]) => {
            const pending = new Map(visible.map(ref => [getReferenceKey(ref), ref]));
            const queue = [...pending.values()];
            const ordered = previous.flatMap(reference => {
                const id = getReferenceKey(reference);

                return available.has(id) || pending.has(id) ? queue.splice(0, 1) : [reference];
            });

            return [...ordered, ...queue];
        },
    };
};

const removeFromLayout = (
    layout: StoredAccountFolders,
    removed: ReadonlySet<string>,
): StoredAccountFolders => ({
    ...layout,
    folders: layout.folders.map(folder => ({
        ...folder,
        accounts: without(folder.accounts, removed),
    })),
    looseAccounts: without(layout.looseAccounts, removed),
    hiddenAccounts: without(layout.hiddenAccounts ?? [], removed),
});

export type AccountPlacement = { folderId?: string; isHidden?: boolean; index?: number };

type MoveAccountParams = AccountPlacement & { accountKey: AccountKey };

type MoveAccountThunkState = LayoutState;

export const moveAccountThunk = createThunk<
    void,
    MoveAccountParams,
    { state: MoveAccountThunkState }
>(
    '@suite/account-folders/moveAccount',
    ({ accountKey, folderId, isHidden, index }, { getState, dispatch }) => {
        const deviceState = selectDeviceStaticSessionId(getState());
        if (!deviceState) return;

        const current = selectLayout(getState());
        const { layout, getReferences, reorder } = getLayoutEditor(getState());
        const moved = getReferences([accountKey]);
        const next = removeFromLayout(layout, toReferenceKeys(moved));

        const insert = (saved: AccountReference[], visibleKeys: AccountKey[]) => {
            if (index === undefined) return [...saved, ...moved];

            const keys = visibleKeys.filter(key => key !== accountKey);

            return reorder(saved, [
                ...getReferences(keys.slice(0, index)),
                ...moved,
                ...getReferences(keys.slice(index)),
            ]);
        };

        if (isHidden) {
            next.hiddenAccounts = insert(next.hiddenAccounts ?? [], current.hiddenAccountKeys);
        } else if (folderId) {
            next.folders = next.folders.map(folder => {
                if (folder.id !== folderId) return folder;

                const visible = current.folders.find(({ id }) => id === folderId);

                return {
                    ...folder,
                    sort: index === undefined ? folder.sort : 'custom',
                    accounts: insert(folder.accounts, visible?.accountKeys ?? []),
                };
            });
        } else {
            next.looseAccounts = insert(next.looseAccounts, current.looseAccountKeys);
            if (index !== undefined) next.looseSort = 'custom';
        }

        dispatch(updateAccountFolders({ deviceState, layout: next }));
    },
);

type SetAccountSortParams = { folderId?: string; sort: AccountSort };

type SetAccountSortThunkState = SelectedLayoutState;

// The saved references always hold the manual order. Sorting only changes how they are shown.
export const setAccountSortThunk = createThunk<
    void,
    SetAccountSortParams,
    { state: SetAccountSortThunkState }
>('@suite/account-folders/setSort', ({ folderId, sort }, { getState, dispatch }) => {
    const deviceState = selectDeviceStaticSessionId(getState());
    if (!deviceState) return;

    const layout = selectSelectedLayout(getState());
    dispatch(
        updateAccountFolders({
            deviceState,
            layout: folderId
                ? {
                      ...layout,
                      folders: layout.folders.map(folder =>
                          folder.id === folderId ? { ...folder, sort } : folder,
                      ),
                  }
                : { ...layout, looseSort: sort },
        }),
    );
});

type MoveFolderParams = { folderId: string; index: number };

type MoveFolderThunkState = SelectedLayoutState;

export const moveFolderThunk = createThunk<void, MoveFolderParams, { state: MoveFolderThunkState }>(
    '@suite/account-folders/moveFolder',
    ({ folderId, index }, { getState, dispatch }) => {
        const deviceState = selectDeviceStaticSessionId(getState());
        const layout = selectSelectedLayout(getState());
        const moved = layout.folders.find(folder => folder.id === folderId);
        if (!deviceState || !moved) return;

        const folders = layout.folders
            .filter(folder => folder !== moved)
            .toSpliced(index, 0, moved);
        dispatch(updateAccountFolders({ deviceState, layout: { ...layout, folders } }));
    },
);

type SaveFolderThunkState = LayoutState;

export const saveFolderThunk = createThunk<void, AccountFolder, { state: SaveFolderThunkState }>(
    '@suite/account-folders/saveFolder',
    ({ accountKeys, ...folder }, { getState, dispatch }) => {
        const deviceState = selectDeviceStaticSessionId(getState());
        if (!deviceState) return;

        const { layout, getReferences } = getLayoutEditor(getState());
        const previousKeys =
            selectAccountFolders(getState()).find(({ id }) => id === folder.id)?.accountKeys ?? [];
        const added = getReferences(accountKeys.filter(key => !previousKeys.includes(key)));
        const removed = getReferences(previousKeys.filter(key => !accountKeys.includes(key)));
        const next = removeFromLayout(layout, toReferenceKeys([...added, ...removed]));
        const saved = next.folders.find(({ id }) => id === folder.id);
        const updated = { ...folder, accounts: [...(saved?.accounts ?? []), ...added] };

        dispatch(
            updateAccountFolders({
                deviceState,
                layout: {
                    ...next,
                    folders: saved
                        ? next.folders.map(entry => (entry === saved ? updated : entry))
                        : [...next.folders, updated],
                    looseAccounts: [...next.looseAccounts, ...removed],
                },
            }),
        );
    },
);

type RemoveFolderParams = { folderId: string };

type RemoveFolderThunkState = LayoutState;

export const removeFolderThunk = createThunk<
    void,
    RemoveFolderParams,
    { state: RemoveFolderThunkState }
>('@suite/account-folders/removeFolder', ({ folderId }, { getState, dispatch }) => {
    const deviceState = selectDeviceStaticSessionId(getState());
    const { layout } = getLayoutEditor(getState());
    const removed = layout.folders.find(folder => folder.id === folderId);
    if (!deviceState || !removed) return;

    dispatch(
        updateAccountFolders({
            deviceState,
            layout: {
                ...layout,
                folders: layout.folders.filter(folder => folder !== removed),
                looseAccounts: [...layout.looseAccounts, ...removed.accounts],
            },
        }),
    );
});

type DismissAccountFoldersTipThunkState = SelectedLayoutState;

export const dismissAccountFoldersTipThunk = createThunk<
    void,
    void,
    { state: DismissAccountFoldersTipThunkState }
>('@suite/account-folders/dismissTip', (_, { getState, dispatch }) => {
    const deviceState = selectDeviceStaticSessionId(getState());
    if (!deviceState || selectAccountFoldersTipSeen(getState())) return;

    dispatch(
        updateAccountFolders({
            deviceState,
            layout: { ...selectSelectedLayout(getState()), tipSeen: true },
        }),
    );
});
