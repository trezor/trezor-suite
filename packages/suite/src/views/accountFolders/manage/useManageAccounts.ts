import { useState } from 'react';
import { useSelector } from 'react-redux';

import { type AssetAccount, selectDeviceAssetAccounts } from '@suite-common/assets';
import { selectEvmAccountsByKey, selectVisibleDeviceAccountsMap } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { isPositiveBalance, isZero } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import {
    type AccountPlacement,
    getReferenceKey,
    moveAccountThunk,
    moveFolderThunk,
    removeFolderThunk,
    saveFolderThunk,
    selectAccountFolders,
    selectHiddenAccountKeys,
    selectLooseAccountKeys,
    selectLooseAccountSort,
    setAccountSortThunk,
} from '#src/reducers/wallet/accountFolders';
import { type AccountFolder, type AccountSort } from '#src/types/wallet/accountFolders';

export type ManagedItem = { kind: 'account'; key: AccountKey } | { kind: 'folder'; id: string };
export type HideDialogState = {
    action: 'hide';
    accountReference: string;
    index?: number;
    folder?: AccountFolder;
    warning?: 'TR_HIDE_ACCOUNT_FUNDS' | 'TR_HIDE_ACCOUNT_UNKNOWN';
};
export type FolderDialogState =
    | { action: 'edit'; folder?: AccountFolder; accountKey?: AccountKey }
    | { action: 'remove'; folder: AccountFolder };

const getHideWarning = (accounts: Account[], balances: readonly AssetAccount[]) => {
    const keys = new Set(accounts.map(account => account.key));
    if (
        balances.some(
            balance => keys.has(balance.accountKey) && isPositiveBalance(balance.cryptoBalance),
        )
    ) {
        return 'TR_HIDE_ACCOUNT_FUNDS';
    }
    if (
        accounts.some(
            account =>
                account.failed ||
                !isZero(account.balance) ||
                account.tokens?.some(
                    token => token.balance === undefined || !isZero(token.balance),
                ),
        )
    ) {
        return 'TR_HIDE_ACCOUNT_UNKNOWN';
    }
};

export const useManageAccounts = () => {
    const folders = useSelector(selectAccountFolders);
    const looseAccountKeys = useSelector(selectLooseAccountKeys);
    const looseSort = useSelector(selectLooseAccountSort);
    const hiddenAccountKeys = useSelector(selectHiddenAccountKeys);
    const byKey = useSelector(selectVisibleDeviceAccountsMap);
    const groups = useSelector(selectEvmAccountsByKey);
    const balances = useSelector(selectDeviceAssetAccounts);
    const [dragged, setDragged] = useState<ManagedItem>();
    const [dialog, setDialog] = useState<FolderDialogState | HideDialogState>();
    const { dispatch } = useServices(injectDispatch);
    const byReference = new Map(
        dialog
            ? Array.from(byKey.values(), account => [getReferenceKey(account), account] as const)
            : [],
    );

    const setSort = (folderId: string | undefined, sort: AccountSort) =>
        dispatch(setAccountSortThunk({ folderId, sort }));

    const move = (item: ManagedItem, destination: AccountPlacement) => {
        if (item.kind === 'folder') {
            if (destination.index !== undefined) {
                dispatch(moveFolderThunk({ folderId: item.id, index: destination.index }));
            }

            return;
        }

        if (destination.isHidden && !hiddenAccountKeys.includes(item.key)) {
            const account = byKey.get(item.key);
            if (!account) return;

            const folder = folders.find(entry => entry.accountKeys.includes(item.key));
            const warning = getHideWarning(groups.get(account.key) ?? [account], balances);
            if (folder || warning) {
                setDialog({
                    action: 'hide',
                    accountReference: getReferenceKey(account),
                    index: destination.index,
                    folder,
                    warning,
                });

                return;
            }
        }

        dispatch(moveAccountThunk({ accountKey: item.key, ...destination }));
    };

    const confirmHide = (confirmation: HideDialogState) => {
        const account = byReference.get(confirmation.accountReference);
        if (!account) {
            setDialog(undefined);

            return;
        }

        const warning = getHideWarning(groups.get(account.key) ?? [account], balances);
        if (warning !== confirmation.warning) {
            setDialog({ ...confirmation, warning });

            return;
        }

        dispatch(
            moveAccountThunk({
                accountKey: account.key,
                isHidden: true,
                index: confirmation.index,
            }),
        );
        setDialog(undefined);
    };

    const saveFolder = (folder: AccountFolder) => {
        dispatch(saveFolderThunk(folder));
        setDialog(undefined);
    };

    const removeFolder = (folder: AccountFolder) => {
        dispatch(removeFolderThunk({ folderId: folder.id }));
        setDialog(undefined);
    };

    return {
        folders,
        looseAccountKeys,
        hiddenAccountKeys,
        looseSort,
        setSort,
        byKey,
        byReference,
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
