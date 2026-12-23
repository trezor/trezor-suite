import { useSelector } from 'react-redux';

import { useTranslation } from '@suite/intl';
import { getNetwork, getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { type AccountsRootState, selectAccounts } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';

import {
    type OwnAddress,
    type SearchAction,
    type SearchGroup,
    type SearchPage,
} from './globalSearchTypes';
import { type GetAssetNaming, aggregateSearchAssets, buildSearchGroups } from './globalSearchUtils';
import {
    type MultichainAccountsRootState,
    selectMultichainAccounts,
} from '../multichainAccounts/multichainAccountSelectors';
import { type MultichainAccount } from '../multichainAccounts/multichainAccountTypes';
import { type NorthStarRootState, selectRecentSearches } from '../state/northStarSlice';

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

const getOwnAddresses = (
    multichainAccounts: readonly MultichainAccount[],
    networkAccounts: readonly Account[],
): OwnAddress[] => {
    const networkAccountsByKey = new Map(networkAccounts.map(account => [account.key, account]));

    return multichainAccounts.flatMap(multichainAccount =>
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
    );
};

/** The groups of results for what stands in the search field. Nothing leaves the device. */
export const useGlobalSearchGroups = (query: string): SearchGroup[] => {
    const multichainAccounts = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccounts(state),
    );
    const networkAccounts = useSelector((state: AccountsRootState) => selectAccounts(state));
    const recentSearches = useSelector((state: NorthStarRootState) => selectRecentSearches(state));
    const { translationString } = useTranslation();

    const settings = translationString('TR_SETTINGS');
    const getSettingsTab = (tab: string) => translationString('TR_NS_SEARCH_SETTINGS_TAB', { tab });

    const pages: SearchPage[] = [
        { routeName: 'suite-index', title: translationString('TR_HOME') },
        { routeName: 'wallet-trading-exchange', title: translationString('TR_TRADING_SWAP') },
        { routeName: 'suite-earn', title: translationString('TR_EARN') },
        { routeName: 'notifications-index', title: translationString('TR_NOTIFICATIONS') },
        { routeName: 'history-index', title: translationString('TR_NS_HISTORY') },
        { routeName: 'settings-index', title: settings },
        {
            routeName: 'settings-device',
            title: translationString('TR_DEVICE'),
            subtitle: getSettingsTab(translationString('TR_DEVICE')),
        },
        {
            routeName: 'settings-coins',
            title: translationString('TR_COINS'),
            subtitle: getSettingsTab(translationString('TR_COINS')),
        },
        {
            routeName: 'settings-connected-apps',
            title: translationString('TR_CONNECTED_APPS'),
            subtitle: getSettingsTab(translationString('TR_CONNECTED_APPS')),
        },
    ];

    const actions: SearchAction[] = [
        {
            action: 'receive',
            title: translationString('TR_NS_RECEIVE'),
            subtitle: translationString('TR_NS_SEARCH_RECEIVE_DESCRIPTION'),
        },
        { action: 'new-account', title: translationString('TR_NS_NEW_ACCOUNT') },
    ];

    return buildSearchGroups({
        query,
        assets: aggregateSearchAssets({ multichainAccounts, getAssetNaming }),
        accounts: multichainAccounts.map(account => ({
            multichainAccountId: account.id,
            name: account.name,
            icon: account.icon,
            colour: account.colour,
            fiatValue: account.totals.fiatValue,
        })),
        pages,
        actions,
        ownAddresses: getOwnAddresses(multichainAccounts, networkAccounts),
        recentSearches,
    });
};
