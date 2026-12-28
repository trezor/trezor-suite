import { useSelector } from 'react-redux';

import { type TranslationKey, useTranslation } from '@suite/intl';
import { type AnchorType, type Route } from '@suite/router';
import { injectAddressValidator } from '@suite-common/networks';
import { useServices } from '@trezor/dependency-injection';

import {
    type OwnAddress,
    type SearchAccount,
    type SearchAction,
    type SearchAsset,
    type SearchGroup,
    type SearchPage,
} from './globalSearchTypes';
import { buildSearchGroups } from './globalSearchUtils';
import { findSendToAddressCommands, parseSearchCommands } from './searchCommands';
import {
    type SearchDataRootState,
    selectSearchAccounts,
    selectSearchAssets,
    selectSearchFundedNetworks,
    selectSearchOwnAddresses,
} from './searchDataSelectors';
import { buildSearchHints } from './searchHints';
import { type NorthStarRootState, selectRecentSearches } from '../state/northStarSlice';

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

type FundedNetwork = ReturnType<typeof selectSearchFundedNetworks>[number];

const NO_GROUPS: SearchGroup[] = [];
const NO_ASSETS: SearchAsset[] = [];
const NO_ACCOUNTS: SearchAccount[] = [];
const NO_ADDRESSES: OwnAddress[] = [];
const NO_NETWORKS: FundedNetwork[] = [];

/**
 * The groups of results for what stands in the search field. Nothing leaves the device. While
 * the search is closed nothing is matched and none of the wallet's data is prepared for it.
 */
export const useGlobalSearchGroups = (query: string, isActive = true): SearchGroup[] => {
    const assets = useSelector((state: SearchDataRootState) =>
        isActive ? selectSearchAssets(state) : NO_ASSETS,
    );
    const accounts = useSelector((state: SearchDataRootState) =>
        isActive ? selectSearchAccounts(state) : NO_ACCOUNTS,
    );
    const ownAddresses = useSelector((state: SearchDataRootState) =>
        isActive ? selectSearchOwnAddresses(state) : NO_ADDRESSES,
    );
    const fundedNetworks = useSelector((state: SearchDataRootState) =>
        isActive ? selectSearchFundedNetworks(state) : NO_NETWORKS,
    );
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

    if (!isActive) {
        return NO_GROUPS;
    }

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
                networks: fundedNetworks,
                isAddressValid: (networkSymbol, address) =>
                    addressValidator.isAddressValid(networkSymbol, address),
            }),
        ],
    });
};
