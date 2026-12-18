import { type PayloadAction, createSlice } from '@reduxjs/toolkit';

import {
    type DeviceRootState,
    deviceActions,
    selectDeviceStaticSessionId,
} from '@suite-common/device';
import {
    type WalletCoreCompoundRootState,
    selectAllAccountsToList,
    selectVisibleDeviceAccountsMap,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { type StaticSessionId } from '@trezor/connect';
import { createThunk, createWeakMapSelector } from '@trezor/redux-utils';

import { storageLoad } from '#src/actions/suite/storageLifecycleActions';
import {
    type AccountFolderLayout,
    type AccountFoldersState,
    type AccountReference,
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

// Discovery uses a temporary descriptor on failure. Match the same account after a retry.
const getReferenceKey = ({ symbol, accountType, index }: AccountReference) =>
    `${symbol}:${accountType}:${index}`;

const selectLayout = createWeakMapSelector.withTypes<LayoutState>()(
    [selectDeviceStaticSessionId, selectSelectedLayout, selectAllAccountsToList],
    (sessionId, layout, accounts): AccountFolderLayout => {
        if (!sessionId) return { folders: [], looseAccountKeys: [], hiddenAccountKeys: [] };

        const remaining = new Map(accounts.map(account => [getReferenceKey(account), account.key]));
        const takeKeys = (references: AccountReference[]) => {
            const keys: AccountKey[] = [];
            for (const reference of references) {
                const id = getReferenceKey(reference);
                const key = remaining.get(id);
                if (key) {
                    keys.push(key);
                    remaining.delete(id);
                }
            }

            return keys;
        };

        const hiddenAccountKeys = takeKeys(layout.hiddenAccounts ?? []);
        const folders = layout.folders.map(({ accounts: refs, ...folder }) => ({
            ...folder,
            accountKeys: takeKeys(refs),
        }));
        const looseAccountKeys = takeKeys(layout.looseAccounts);

        return {
            folders,
            hiddenAccountKeys,
            looseAccountKeys: [...looseAccountKeys, ...remaining.values()],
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

type SetAccountFolderLayoutThunkState = LayoutState;

export const setAccountFolderLayoutThunk = createThunk<
    void,
    AccountFolderLayout,
    { state: SetAccountFolderLayoutThunkState }
>(
    '@suite/account-folders/setLayout',
    ({ folders, looseAccountKeys, hiddenAccountKeys }, { getState, dispatch }) => {
        const deviceState = selectDeviceStaticSessionId(getState());
        if (!deviceState) return;

        const previous = selectSelectedLayout(getState());
        const available = new Map(
            selectAllAccountsToList(getState()).map(account => [account.key, account]),
        );
        const availableReferences = new Set(Array.from(available.values(), getReferenceKey));
        const previousFolders = new Map(
            previous.folders.map(folder => [folder.id, folder.accounts]),
        );
        const assigned = new Set<AccountKey>();
        const toReferences = (keys: AccountKey[], old: AccountReference[] = []) => {
            const references: AccountReference[] = [];
            for (const key of keys) {
                const account = available.get(key);
                if (!account || assigned.has(key)) continue;
                assigned.add(key);
                const { symbol, accountType, index } = account;
                references.push({ symbol, accountType, index });
            }

            // Keep unavailable networks in their previous slots while reordering the visible accounts.
            const ordered: AccountReference[] = [];
            let next = 0;
            for (const ref of old) {
                const replacement = references[next];
                if (!availableReferences.has(getReferenceKey(ref))) {
                    ordered.push(ref);
                } else if (replacement) {
                    ordered.push(replacement);
                    next++;
                }
            }

            return ordered.concat(references.slice(next));
        };

        const layout = {
            hiddenAccounts: toReferences(hiddenAccountKeys, previous.hiddenAccounts),
            folders: folders.map(({ accountKeys, ...folder }) => ({
                ...folder,
                accounts: toReferences(accountKeys, previousFolders.get(folder.id)),
            })),
            looseAccounts: toReferences(looseAccountKeys, previous.looseAccounts),
            tipSeen: previous.tipSeen,
        };

        dispatch(updateAccountFolders({ deviceState, layout }));
    },
);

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
