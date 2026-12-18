import { type TranslationKey } from '@suite/intl';
import { selectSelectedDevice } from '@suite-common/device';
import { selectSupportedNetworkSymbols } from '@suite-common/networks';
import {
    type WalletCoreCompoundRootState,
    accountsActions,
    selectDeviceAccountsForNetworkSymbolAndAccountType,
    selectEnabledSupportedNetworks,
    selectHasRunningDiscovery,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { getAvailableAccountTypes, prepareNewAccountPayload } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createThunk } from '@trezor/redux-utils';

import { verifyAvailability } from '#src/components/suite/modals/ReduxModal/UserContextModal/AddAccountModal/verifyAvailability';
import {
    type AccountFoldersRootState,
    moveAccountThunk,
    selectAccountFolders,
    selectLooseAccountKeys,
    selectStoredAccountFolders,
} from '#src/reducers/wallet/accountFolders';
import { type AccountReference } from '#src/types/wallet/accountFolders';

type FolderDestination = {
    index: number;
    lastAccount: Account;
};

export const selectFolderReceiveDestination = (
    state: AddFolderReceiveAccountThunkState,
    symbol: NetworkSymbol,
): FolderDestination | TranslationKey => {
    const device = selectSelectedDevice(state);
    if (!device?.connected || !device.available || !device.state?.staticSessionId) {
        return 'TR_TO_ADD_NEW_ACCOUNT_PLEASE_CONNECT';
    }

    if (selectHasRunningDiscovery(state)) return 'TR_TO_ADD_NEW_ACCOUNT_WAIT_FOR_DISCOVERY';

    const accounts = selectDeviceAccountsForNetworkSymbolAndAccountType(
        state,
        symbol,
        'normal',
    ).toSorted((a, b) => a.index - b.index);
    const last = accounts.at(-1);
    if (
        !selectEnabledSupportedNetworks(state).includes(symbol) ||
        !last ||
        accounts.some(account => account.failed)
    ) {
        return 'TR_GLOBAL_RECEIVE_NO_ACCOUNT_FOUND';
    }

    // Discovery exposes the first normal account even when the network has never been used.
    if (last.index === 0 && last.empty && selectLooseAccountKeys(state).includes(last.key)) {
        return { index: 0, lastAccount: last };
    }

    const disabled = verifyAvailability({
        scopedAccounts: accounts,
        unavailableCapability: device.unavailableCapabilities?.[symbol],
    });
    if (disabled) return disabled;

    const index = last.visible ? last.index + 1 : last.index;
    // Manual EVM creation permits gaps. Folder Receive must not skip an unused account.
    if (accounts.some(account => account.index < index && account.empty)) {
        return 'MODAL_ADD_ACCOUNT_NO_EMPTY_ACCOUNT';
    }

    const layout = selectStoredAccountFolders(state, device.state.staticSessionId);
    // A disabled network may still have a saved position in another folder or in Hidden.
    const isDestination = (ref: AccountReference) =>
        ref.symbol === symbol && ref.accountType === 'normal' && ref.index === index;
    if (
        layout?.hiddenAccounts?.some(isDestination) ||
        layout?.folders.some(folder => folder.accounts.some(isDestination))
    ) {
        return 'TR_GLOBAL_RECEIVE_NO_ACCOUNT_FOUND';
    }

    return { index, lastAccount: last };
};

type AddFolderReceiveAccountParams = {
    symbol: NetworkSymbol;
    folderId: string;
    index: number;
};

export type AddFolderReceiveAccountThunkState = AccountFoldersRootState &
    WalletCoreCompoundRootState;

export const addFolderReceiveAccountThunk = createThunk<
    Account | undefined,
    AddFolderReceiveAccountParams,
    { state: AddFolderReceiveAccountThunkState }
>(
    '@suite/account-folders/addReceiveAccount',
    async ({ symbol, folderId, index }, { getState, dispatch, signal }) => {
        const device = selectSelectedDevice(getState());
        const destination = selectFolderReceiveDestination(getState(), symbol);
        const hasFolder = () =>
            selectAccountFolders(getState()).some(folder => folder.id === folderId);
        if (
            !device ||
            !hasFolder() ||
            typeof destination === 'string' ||
            index !== destination.index
        ) {
            return;
        }

        let account = destination.lastAccount;
        if (index !== account.index) {
            const payload = await prepareNewAccountPayload({
                networkSymbol: symbol,
                accountType: 'normal',
                index,
                backendType: account.backendType === 'coinjoin' ? undefined : account.backendType,
                accountTypes: getAvailableAccountTypes(symbol),
                device,
            });
            const current = selectFolderReceiveDestination(getState(), symbol);
            if (
                payload instanceof Error ||
                signal.aborted ||
                !hasFolder() ||
                device.state?.staticSessionId !==
                    selectSelectedDevice(getState())?.state?.staticSessionId ||
                typeof current === 'string' ||
                current.index !== index ||
                current.lastAccount.key !== account.key
            ) {
                return;
            }

            const action = accountsActions.createAccount(
                payload,
                selectSupportedNetworkSymbols(getState()),
            );
            dispatch(action);
            account = action.payload.account;
        } else if (!account.visible) {
            const action = accountsActions.changeAccountVisibility(account);
            dispatch(action);
            account = action.payload.account;
        }

        const { key } = account;
        if (!selectLooseAccountKeys(getState()).includes(key)) return;

        dispatch(moveAccountThunk({ accountKey: key, folderId }));

        return account;
    },
);
