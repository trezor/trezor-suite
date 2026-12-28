import { useSelector } from 'react-redux';

import { type NetworkSymbol } from '@trezor/network-module-types';

import { type WalletStatus, scopeWalletStatus } from './walletStatus';
import { type WalletStatusRootState, selectWalletStatus } from './walletStatusSelectors';
import {
    selectMultichainAccountById,
    selectMultichainAccounts,
} from '../multichainAccounts/multichainAccountSelectors';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

type UseWalletStatusParams = {
    /** Only this account's networks and prices count. */
    multichainAccountId?: MultichainAccountId;
    /** Only this network counts. */
    networkSymbol?: NetworkSymbol;
};

/**
 * What stands between the user and up-to-date numbers: the whole wallet's status, or the status
 * of the one account or network a page or dialog is about.
 */
export const useWalletStatus = ({
    multichainAccountId,
    networkSymbol,
}: UseWalletStatusParams = {}): WalletStatus => {
    const status = useSelector((state: WalletStatusRootState) => selectWalletStatus(state));
    const account = useSelector((state: WalletStatusRootState) =>
        selectMultichainAccountById(state, multichainAccountId),
    );
    const accounts = useSelector((state: WalletStatusRootState) => selectMultichainAccounts(state));

    if (account === undefined && networkSymbol === undefined) {
        return status;
    }

    const scopedAccounts = account === undefined ? accounts : [account];
    const assets = scopedAccounts
        .flatMap(scopedAccount => scopedAccount.assets)
        .filter(asset => networkSymbol === undefined || asset.networkSymbol === networkSymbol);

    return scopeWalletStatus({
        status,
        networkSymbols:
            networkSymbol === undefined
                ? scopedAccounts.flatMap(scopedAccount => scopedAccount.networkSymbols)
                : [networkSymbol],
        assets,
    });
};
