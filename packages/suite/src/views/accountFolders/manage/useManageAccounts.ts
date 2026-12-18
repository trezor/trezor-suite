import { useState } from 'react';
import { useSelector } from 'react-redux';

import { type AssetAccount, selectDeviceAssetAccounts } from '@suite-common/assets';
import { selectVisibleDeviceAccountsMap } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { isPositiveBalance, isZero } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import {
    selectAccountFolders,
    selectHiddenAccountKeys,
    selectLooseAccountKeys,
    setAccountFolderLayoutThunk,
} from '#src/reducers/wallet/accountFolders';
import { type AccountFolder } from '#src/types/wallet/accountFolders';

export type ManagedItem = { kind: 'account'; key: AccountKey } | { kind: 'folder'; id: string };
type Destination = { folderId?: string; isHidden?: boolean; index?: number };
export type HideDialogState = {
    action: 'hide';
    accountKey: AccountKey;
    index?: number;
    folder?: AccountFolder;
    warning?: 'TR_HIDE_ACCOUNT_FUNDS' | 'TR_HIDE_ACCOUNT_UNKNOWN';
};
export type FolderDialogState =
    | { action: 'edit'; folder?: AccountFolder; accountKey?: AccountKey }
    | { action: 'remove'; folder: AccountFolder };

const getHideWarning = (account: Account, balances: readonly AssetAccount[]) => {
    if (account.failed) return 'TR_HIDE_ACCOUNT_UNKNOWN';
    if (
        balances.some(
            balance =>
                balance.accountKey === account.key && isPositiveBalance(balance.cryptoBalance),
        )
    ) {
        return 'TR_HIDE_ACCOUNT_FUNDS';
    }
    if (
        !isZero(account.balance) ||
        account.tokens?.some(token => token.balance === undefined || !isZero(token.balance))
    ) {
        return 'TR_HIDE_ACCOUNT_UNKNOWN';
    }
};

export const useManageAccounts = () => {
    const folders = useSelector(selectAccountFolders);
    const looseAccountKeys = useSelector(selectLooseAccountKeys);
    const hiddenAccountKeys = useSelector(selectHiddenAccountKeys);
    const byKey = useSelector(selectVisibleDeviceAccountsMap);
    const balances = useSelector(selectDeviceAssetAccounts);
    const [dragged, setDragged] = useState<ManagedItem>();
    const [dialog, setDialog] = useState<FolderDialogState | HideDialogState>();
    const { dispatch } = useServices(injectDispatch);

    const moveAccount = (accountKey: AccountKey, destination: Destination) => {
        const moveKey = (keys: AccountKey[], isTarget: boolean) => {
            const remaining = keys.filter(key => key !== accountKey);

            return isTarget
                ? remaining.toSpliced(destination.index ?? remaining.length, 0, accountKey)
                : remaining;
        };
        dispatch(
            setAccountFolderLayoutThunk({
                folders: folders.map(folder => ({
                    ...folder,
                    accountKeys: moveKey(folder.accountKeys, folder.id === destination.folderId),
                })),
                looseAccountKeys: moveKey(
                    looseAccountKeys,
                    !destination.folderId && !destination.isHidden,
                ),
                hiddenAccountKeys: moveKey(hiddenAccountKeys, !!destination.isHidden),
            }),
        );
    };

    const move = (item: ManagedItem, destination: Destination) => {
        if (item.kind === 'folder') {
            const folder = folders.find(entry => entry.id === item.id);
            if (!folder || destination.index === undefined) return;

            const reordered = folders
                .filter(entry => entry !== folder)
                .toSpliced(destination.index, 0, folder);
            dispatch(
                setAccountFolderLayoutThunk({
                    folders: reordered,
                    looseAccountKeys,
                    hiddenAccountKeys,
                }),
            );

            return;
        }

        if (destination.isHidden && !hiddenAccountKeys.includes(item.key)) {
            const account = byKey.get(item.key);
            if (!account) return;

            const folder = folders.find(entry => entry.accountKeys.includes(item.key));
            const warning = getHideWarning(account, balances);
            if (folder || warning) {
                setDialog({
                    action: 'hide',
                    accountKey: item.key,
                    index: destination.index,
                    folder,
                    warning,
                });

                return;
            }
        }

        moveAccount(item.key, destination);
    };

    const confirmHide = ({ accountKey, index }: HideDialogState) => {
        moveAccount(accountKey, { isHidden: true, index });
        setDialog(undefined);
    };

    const saveFolder = (updated: AccountFolder) => {
        const members = new Set(updated.accountKeys);
        const previous = folders.find(folder => folder.id === updated.id);
        const remaining = folders.map(folder =>
            folder === previous
                ? updated
                : { ...folder, accountKeys: folder.accountKeys.filter(key => !members.has(key)) },
        );
        dispatch(
            setAccountFolderLayoutThunk({
                hiddenAccountKeys,
                folders: previous ? remaining : [...remaining, updated],
                looseAccountKeys: [...looseAccountKeys, ...(previous?.accountKeys ?? [])].filter(
                    key => !members.has(key),
                ),
            }),
        );
        setDialog(undefined);
    };

    const removeFolder = (folder: AccountFolder) => {
        dispatch(
            setAccountFolderLayoutThunk({
                hiddenAccountKeys,
                folders: folders.filter(entry => entry.id !== folder.id),
                looseAccountKeys: [...looseAccountKeys, ...folder.accountKeys],
            }),
        );
        setDialog(undefined);
    };

    return {
        folders,
        looseAccountKeys,
        hiddenAccountKeys,
        byKey,
        move,
        confirmHide,
        dragged,
        setDragged,
        dialog,
        setDialog,
        saveFolder,
        removeFolder,
    };
};

export type AccountManager = ReturnType<typeof useManageAccounts>;
