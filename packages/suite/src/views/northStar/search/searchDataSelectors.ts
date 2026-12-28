import { getNetwork, getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { type AccountsRootState, selectAccounts } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { type OwnAddress, type SearchAccount, type SearchAsset } from './globalSearchTypes';
import { type GetAssetNaming, aggregateSearchAssets } from './globalSearchUtils';
import { type CommandAsset } from './searchCommandTypes';
import {
    type MultichainAccountsRootState,
    selectMultichainAccounts,
} from '../multichainAccounts/multichainAccountSelectors';

// What the search matches against is worked out when the wallet's data changes, not on every
// keystroke: the selectors below hand back the same lists until an account or a rate moves.

export type SearchDataRootState = MultichainAccountsRootState & AccountsRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<SearchDataRootState>();

const getAssetNaming: GetAssetNaming = (networkSymbol, token) => {
    const networkName = getNetwork(networkSymbol).name;

    if (token === undefined) {
        return {
            name: networkName,
            symbol: getNetworkDisplaySymbol(networkSymbol),
            networkName,
        };
    }

    const symbol = (token.symbol ?? '').toUpperCase();

    return { name: token.name ?? symbol, symbol, networkName };
};

// A Bitcoin-like account is described by its public key and receives on many addresses; other
// networks receive on the one address that describes the account.
const getAccountAddresses = (account: Account): string[] =>
    account.networkType === 'bitcoin'
        ? [
              ...(account.addresses?.used ?? []),
              ...(account.addresses?.unused ?? []),
              ...(account.addresses?.change ?? []),
          ].map(({ address }) => address)
        : [account.descriptor];

export const selectSearchAssets = createMemoizedSelector(
    [selectMultichainAccounts],
    (multichainAccounts): SearchAsset[] =>
        returnStableArrayIfEmpty(aggregateSearchAssets({ multichainAccounts, getAssetNaming })),
);

export const selectSearchAccounts = createMemoizedSelector(
    [selectMultichainAccounts],
    (multichainAccounts): SearchAccount[] =>
        returnStableArrayIfEmpty(
            multichainAccounts.map(account => ({
                multichainAccountId: account.id,
                name: account.name,
                icon: account.icon,
                colour: account.colour,
                fiatValue: account.totals.fiatValue,
            })),
        ),
);

export const selectSearchOwnAddresses = createMemoizedSelector(
    [selectMultichainAccounts, selectAccounts],
    (multichainAccounts, networkAccounts): OwnAddress[] => {
        const networkAccountsByKey = new Map(
            networkAccounts.map(account => [account.key, account]),
        );

        return returnStableArrayIfEmpty(
            multichainAccounts.flatMap(multichainAccount =>
                multichainAccount.accountKeys.flatMap(accountKey => {
                    const account = networkAccountsByKey.get(accountKey);

                    return account === undefined
                        ? []
                        : getAccountAddresses(account).map(address => ({
                              address,
                              multichainAccountId: multichainAccount.id,
                              networkSymbol: account.symbol,
                          }));
                }),
            ),
        );
    },
);

type SearchNetwork = Pick<CommandAsset, 'networkSymbol' | 'networkName'>;

/** A send can only start from a network the wallet has something on. */
export const selectSearchFundedNetworks = createMemoizedSelector(
    [selectMultichainAccounts],
    (multichainAccounts): SearchNetwork[] =>
        returnStableArrayIfEmpty(
            [
                ...new Set(
                    multichainAccounts.flatMap(account =>
                        account.assets
                            .filter(asset => new BigNumber(asset.amount).gt(0))
                            .map(asset => asset.networkSymbol),
                    ),
                ),
            ].map(networkSymbol => ({
                networkSymbol,
                networkName: getNetwork(networkSymbol).name,
            })),
        ),
);
