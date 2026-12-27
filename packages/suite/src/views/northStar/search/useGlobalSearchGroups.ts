import { useSelector } from 'react-redux';

import { type TranslationKey, useTranslation } from '@suite/intl';
import { type AnchorType, type Route } from '@suite/router';
import { injectAddressValidator } from '@suite-common/networks';
import { getNetwork, getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { type AccountsRootState, selectAccounts } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { BigNumber } from '@trezor/utils';

import {
    type OwnAddress,
    type SearchAction,
    type SearchGroup,
    type SearchPage,
} from './globalSearchTypes';
import { type GetAssetNaming, aggregateSearchAssets, buildSearchGroups } from './globalSearchUtils';
import { findSendToAddressCommands, parseSearchCommands } from './searchCommands';
import { buildSearchHints } from './searchHints';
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

type SettingTarget = {
    title: TranslationKey;
    routeName: Route['name'];
    tab: TranslationKey;
    anchor: AnchorType;
};

// Single settings the search can jump to. Each is an anchor Suite's settings pages already
// scroll to and highlight.
const SETTING_TARGETS: readonly SettingTarget[] = [
    { title: 'TR_LANGUAGE', routeName: 'settings-index', tab: 'TR_GENERAL', anchor: 'Language' },
    { title: 'TR_BASE_CURRENCY', routeName: 'settings-index', tab: 'TR_GENERAL', anchor: 'Fiat' },
    { title: 'TR_COLOR_SCHEME', routeName: 'settings-index', tab: 'TR_GENERAL', anchor: 'Theme' },
    { title: 'TR_LABELING', routeName: 'settings-index', tab: 'TR_GENERAL', anchor: 'Labeling' },
    { title: 'TR_TOR', routeName: 'settings-index', tab: 'TR_GENERAL', anchor: 'Tor' },
    {
        title: 'TR_ADDRESS_DISPLAY',
        routeName: 'settings-index',
        tab: 'TR_GENERAL',
        anchor: 'AddressDisplay',
    },
    {
        title: 'TR_ALLOW_ANALYTICS',
        routeName: 'settings-index',
        tab: 'TR_GENERAL',
        anchor: 'Analytics',
    },
    {
        title: 'TR_DEVICE_SETTINGS_PIN_PROTECTION_TITLE',
        routeName: 'settings-device',
        tab: 'TR_DEVICE',
        anchor: 'PinProtection',
    },
    {
        title: 'TR_DEVICE_SETTINGS_PASSPHRASE_TITLE',
        routeName: 'settings-device',
        tab: 'TR_DEVICE',
        anchor: 'Passphrase',
    },
    {
        title: 'TR_DEVICE_SETTINGS_DEVICE_LABEL',
        routeName: 'settings-device',
        tab: 'TR_DEVICE',
        anchor: 'DeviceLabel',
    },
    {
        title: 'TR_BACKUP_RECOVERY_SEED',
        routeName: 'settings-device',
        tab: 'TR_DEVICE',
        anchor: 'BackupRecoverySeed',
    },
    {
        title: 'TR_CHECK_RECOVERY_SEED',
        routeName: 'settings-device',
        tab: 'TR_DEVICE',
        anchor: 'CheckRecoverySeed',
    },
    {
        title: 'TR_DEVICE_SETTINGS_AUTO_LOCK',
        routeName: 'settings-device',
        tab: 'TR_DEVICE',
        anchor: 'Autolock',
    },
];

/** The groups of results for what stands in the search field. Nothing leaves the device. */
export const useGlobalSearchGroups = (query: string): SearchGroup[] => {
    const multichainAccounts = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccounts(state),
    );
    const networkAccounts = useSelector((state: AccountsRootState) => selectAccounts(state));
    const recentSearches = useSelector((state: NorthStarRootState) => selectRecentSearches(state));
    const { translationString } = useTranslation();
    const { addressValidator } = useServices(injectAddressValidator);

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
        ...SETTING_TARGETS.map(({ title, routeName, tab, anchor }) => ({
            routeName,
            title: translationString(title),
            subtitle: getSettingsTab(translationString(tab)),
            anchor,
        })),
    ];

    const actions: SearchAction[] = [
        {
            action: 'receive',
            title: translationString('TR_NS_RECEIVE'),
            subtitle: translationString('TR_NS_SEARCH_RECEIVE_DESCRIPTION'),
        },
        { action: 'new-account', title: translationString('TR_NS_NEW_ACCOUNT') },
    ];

    const assets = aggregateSearchAssets({ multichainAccounts, getAssetNaming });
    const accounts = multichainAccounts.map(account => ({
        multichainAccountId: account.id,
        name: account.name,
        icon: account.icon,
        colour: account.colour,
        fiatValue: account.totals.fiatValue,
    }));
    const ownAddresses = getOwnAddresses(multichainAccounts, networkAccounts);
    // A send can only start from a network the wallet has something on.
    const fundedNetworkSymbols = [
        ...new Set(
            multichainAccounts.flatMap(account =>
                account.assets
                    .filter(asset => new BigNumber(asset.amount).gt(0))
                    .map(asset => asset.networkSymbol),
            ),
        ),
    ];

    return buildSearchGroups({
        query,
        assets,
        accounts,
        pages,
        actions,
        ownAddresses,
        recentSearches,
        // Hints are only shown under an empty field, so they are not worked out while typing.
        hints: query.trim() === '' ? buildSearchHints({ assets, accounts }) : [],
        commands: [
            ...parseSearchCommands({ query, assets, accounts }),
            ...findSendToAddressCommands({
                query,
                ownAddresses,
                networks: fundedNetworkSymbols.map(networkSymbol => ({
                    networkSymbol,
                    networkName: getNetwork(networkSymbol).name,
                })),
                isAddressValid: (networkSymbol, address) =>
                    addressValidator.isAddressValid(networkSymbol, address),
            }),
        ],
    });
};
