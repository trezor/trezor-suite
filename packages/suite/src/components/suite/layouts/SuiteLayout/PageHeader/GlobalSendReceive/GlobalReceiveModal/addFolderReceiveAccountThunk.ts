import { type TranslationKey } from '@suite/intl';
import { selectSelectedDevice } from '@suite-common/device';
import { selectSupportedNetworkSymbols } from '@suite-common/networks';
import {
    type RunAdditionalDiscoveryThunkDeps,
    type RunAdditionalDiscoveryThunkState,
    accountsActions,
    isEvmAccountNetwork,
    isGroupableEvmAccount,
    runAdditionalDiscoveryThunk,
    selectDeviceAccountForNetworkSymbolAndAccountTypeWithIndex,
    selectDeviceAccounts,
    selectDeviceAccountsForNetworkSymbolAndAccountType,
    selectEnabledSupportedNetworks,
    selectEvmAccountMembers,
    selectHasRunningDiscovery,
    selectIsEvmAccountEnabled,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { getAvailableAccountTypes, prepareNewAccountPayload } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createThunk } from '@trezor/redux-utils';

import { getNextEvmAccountIndex } from '#src/components/suite/modals/ReduxModal/UserContextModal/AddAccountModal/addAccountModalUtils';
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
    const isGrouped = selectIsEvmAccountEnabled(state) && isEvmAccountNetwork(symbol);
    const last = isGrouped ? accounts.findLast(isGroupableEvmAccount) : accounts.at(-1);
    if (
        !selectEnabledSupportedNetworks(state).includes(symbol) ||
        !last ||
        accounts.some(account => account.failed)
    ) {
        return 'TR_GLOBAL_RECEIVE_NO_ACCOUNT_FOUND';
    }

    const evmAccounts = isGrouped
        ? selectDeviceAccounts(state).filter(
              account => account.accountType === 'normal' && isGroupableEvmAccount(account),
          )
        : undefined;
    const row = selectEvmAccountMembers(state, last.key)[0] ?? last;
    // Closing Folder Receive during discovery can leave the new shared address unassigned.
    const reuseLast =
        last.empty &&
        selectLooseAccountKeys(state).includes(row.key) &&
        (evmAccounts
            ? evmAccounts.every(
                  account =>
                      account.index < last.index || (account.index === last.index && account.empty),
              )
            : last.index === 0);

    let { index } = last;
    if (!reuseLast) {
        const disabled = verifyAvailability({
            scopedAccounts: accounts,
            unavailableCapability: device.unavailableCapabilities?.[symbol],
        });
        if (disabled) return disabled;

        if (evmAccounts) {
            const next = getNextEvmAccountIndex(evmAccounts);
            if (next === undefined) return 'MODAL_ADD_ACCOUNT_NO_EMPTY_ACCOUNT';
            index = next;
        } else {
            index = last.visible ? last.index + 1 : last.index;
            if (accounts.some(account => account.index < index && account.empty)) {
                return 'MODAL_ADD_ACCOUNT_NO_EMPTY_ACCOUNT';
            }
        }
    }

    // Folder Receive must not skip an unused address. Activity on any sibling counts.
    if (evmAccounts) {
        const used = new Set(
            evmAccounts.filter(account => !account.empty).map(account => account.index),
        );
        if (used.size !== index) return 'MODAL_ADD_ACCOUNT_NO_EMPTY_ACCOUNT';
    }

    const layout = selectStoredAccountFolders(state, device.state.staticSessionId);
    // A disabled network may still have a saved position in another folder or in Hidden.
    const isDestination = (ref: AccountReference) =>
        (isGrouped ? isEvmAccountNetwork(ref.symbol) : ref.symbol === symbol) &&
        ref.accountType === 'normal' &&
        ref.index === index;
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
    RunAdditionalDiscoveryThunkState;

export type AddFolderReceiveAccountThunkDeps = RunAdditionalDiscoveryThunkDeps;

export const addFolderReceiveAccountThunk = createThunk<
    Account | undefined,
    AddFolderReceiveAccountParams,
    { state: AddFolderReceiveAccountThunkState; extra: AddFolderReceiveAccountThunkDeps }
>(
    '@suite/account-folders/addReceiveAccount',
    async ({ symbol, folderId, index }, { getState, dispatch, signal }) => {
        const device = selectSelectedDevice(getState());
        const destination = selectFolderReceiveDestination(getState(), symbol);
        const hasFolder = () =>
            selectAccountFolders(getState()).some(folder => folder.id === folderId);
        if (
            !device?.state?.staticSessionId ||
            !hasFolder() ||
            typeof destination === 'string' ||
            index !== destination.index
        ) {
            return;
        }

        let account = destination.lastAccount;
        const isGrouped = selectIsEvmAccountEnabled(getState()) && isEvmAccountNetwork(symbol);
        if (isGrouped && index !== account.index) {
            const { staticSessionId } = device.state;
            const result = await dispatch(
                runAdditionalDiscoveryThunk({
                    staticSessionId,
                    trigger: 'add-account',
                    addEvmAccount: { accountType: 'normal', index },
                }),
            );
            const added = selectDeviceAccountForNetworkSymbolAndAccountTypeWithIndex(
                getState(),
                symbol,
                'normal',
                index,
            );
            if (
                !runAdditionalDiscoveryThunk.fulfilled.match(result) ||
                signal.aborted ||
                !hasFolder() ||
                staticSessionId !== selectSelectedDevice(getState())?.state?.staticSessionId ||
                !selectIsEvmAccountEnabled(getState()) ||
                !added ||
                !isGroupableEvmAccount(added)
            ) {
                return;
            }

            account = added;
        } else if (index !== account.index) {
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
                (selectIsEvmAccountEnabled(getState()) && isEvmAccountNetwork(symbol)) ||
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

        const { key } = selectEvmAccountMembers(getState(), account.key)[0] ?? account;
        if (!selectLooseAccountKeys(getState()).includes(key)) return;

        dispatch(moveAccountThunk({ accountKey: key, folderId }));

        return account;
    },
);
