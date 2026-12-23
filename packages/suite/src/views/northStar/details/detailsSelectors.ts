import { type AccountsRootState, selectAccounts } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import {
    type MultichainAccountsRootState,
    selectMultichainAccountById,
} from '../multichainAccounts/multichainAccountSelectors';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

export type DetailsRootState = MultichainAccountsRootState & AccountsRootState;

export type MultichainAccountNetwork = {
    networkSymbol: NetworkSymbol;
    /** Undefined when nothing on the network could be priced. */
    fiatValue: BigNumber | undefined;
    isHidden: boolean;
    /** Set when one of the network's accounts failed to load. */
    hasFailed: boolean;
};

/** The network accounts behind a multi-chain account, hidden networks and types included. */
export const selectMultichainNetworkAccounts = (
    state: DetailsRootState,
    multichainAccountId: MultichainAccountId | undefined,
    networkSymbol?: NetworkSymbol,
): Account[] => {
    const multichainAccount = selectMultichainAccountById(state, multichainAccountId);

    if (multichainAccount === undefined) {
        return [];
    }

    return selectAccounts(state).filter(
        account =>
            multichainAccount.allAccountKeys.includes(account.key) &&
            (networkSymbol === undefined || account.symbol === networkSymbol),
    );
};

/** One entry per network of the account, in the order Suite lists the accounts. */
export const selectMultichainAccountNetworks = (
    state: DetailsRootState,
    multichainAccountId: MultichainAccountId | undefined,
): MultichainAccountNetwork[] => {
    const multichainAccount = selectMultichainAccountById(state, multichainAccountId);

    if (multichainAccount === undefined) {
        return [];
    }

    const accounts = selectMultichainNetworkAccounts(state, multichainAccountId);
    const networkSymbols = [...new Set(accounts.map(account => account.symbol))];

    return networkSymbols.map(networkSymbol => {
        const priced = multichainAccount.assets.filter(
            asset => asset.networkSymbol === networkSymbol && asset.fiatValue !== undefined,
        );

        return {
            networkSymbol,
            fiatValue:
                priced.length === 0
                    ? undefined
                    : priced.reduce(
                          (total, asset) => total.plus(asset.fiatValue ?? 0),
                          new BigNumber(0),
                      ),
            isHidden: multichainAccount.hiddenNetworkSymbols.includes(networkSymbol),
            hasFailed: accounts.some(
                account => account.symbol === networkSymbol && account.failed === true,
            ),
        };
    });
};
