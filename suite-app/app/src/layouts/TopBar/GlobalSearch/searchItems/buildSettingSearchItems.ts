import { type TranslationFunction, type TranslationKey } from '@suite/intl';
import { type AnchorSettingSection, SettingsAnchor, mapAnchorToRoute } from '@suite/router';
import { type DeviceRootState, selectIsAnyDeviceSelected } from '@suite-common/device';
import { type IconComponent } from '@trezor/components';
import { isDesktop } from '@trezor/env-utils';
import { CpuIcon, GlobeIcon, PlugsConnectedIcon, SlidersHorizontalIcon } from '@trezor/icons';
import { typedObjectKeys } from '@trezor/utils';

import { type GlobalSearchItem } from '../globalSearchTypes';

export type SettingSearchItemsState = DeviceRootState;

type SettingsSection = Exclude<AnchorSettingSection, 'earn'>;

type SearchableSetting = {
    titleId: TranslationKey;
    keywords?: readonly string[];
    isDesktopOnly?: boolean;
};

const SECTION_ICONS: Record<SettingsSection, IconComponent> = {
    'general-settings': SlidersHorizontalIcon,
    'device-settings': CpuIcon,
    'coin-settings': GlobeIcon,
};

const SECTION_TITLES: Record<SettingsSection, TranslationKey> = {
    'general-settings': 'TR_GLOBAL_SEARCH_SETTINGS_APPLICATION',
    'device-settings': 'TR_GLOBAL_SEARCH_SETTINGS_DEVICE',
    'coin-settings': 'TR_GLOBAL_SEARCH_SETTINGS_NETWORKS',
};

const SECTION_KEYWORDS: Record<SettingsSection, readonly string[]> = {
    'general-settings': ['general', 'preferences'],
    'device-settings': ['trezor', 'hardware'],
    'coin-settings': ['coins', 'crypto', 'enable', 'backends'],
};

// Only the settings whose row can be scrolled to and highlighted. A setting that shows up under
// conditions the search cannot check cheaply, such as an experimental feature, is left out.
const SEARCHABLE_SETTINGS: Partial<Record<keyof typeof SettingsAnchor, SearchableSetting>> = {
    Language: { titleId: 'TR_LANGUAGE', keywords: ['locale', 'translation'] },
    Fiat: { titleId: 'TR_BASE_CURRENCY', keywords: ['fiat', 'usd', 'eur', 'currency'] },
    BitcoinAmountUnit: { titleId: 'TR_BTC_UNITS', keywords: ['sats', 'satoshi', 'bitcoin'] },
    Labeling: {
        titleId: 'TR_GLOBAL_SEARCH_SETTING_LABELING',
        keywords: ['labels', 'dropbox', 'google drive', 'rename'],
    },
    Tor: { titleId: 'TR_TOR_TITLE', keywords: ['privacy', 'onion', 'anonymity'] },
    TorOnionLinks: { titleId: 'TR_ONION_LINKS_TITLE', keywords: ['tor'] },
    Theme: { titleId: 'TR_COLOR_SCHEME', keywords: ['theme', 'dark', 'light', 'appearance'] },
    AddressDisplay: { titleId: 'TR_ADDRESS_DISPLAY', keywords: ['chunked'] },
    BioAuth: {
        titleId: 'TR_BIO_AUTH',
        keywords: ['biometric', 'touch id', 'fingerprint', 'lock'],
        isDesktopOnly: true,
    },
    Analytics: { titleId: 'TR_ALLOW_ANALYTICS', keywords: ['usage data', 'privacy', 'tracking'] },
    ShowLog: { titleId: 'TR_LOG', keywords: ['application log', 'debug', 'support'] },
    ClearStorage: { titleId: 'TR_SUITE_STORAGE', keywords: ['reset', 'clear', 'wipe app'] },
    VersionWithUpdate: { titleId: 'TR_SUITE_VERSION', keywords: ['update', 'release'] },
    EarlyAccess: { titleId: 'TR_EARLY_ACCESS', keywords: ['beta'] },
    AutoStart: { titleId: 'TR_AUTO_START', keywords: ['startup', 'launch'], isDesktopOnly: true },
    AutomaticUpdate: {
        titleId: 'TR_ALLOW_AUTOMATIC_SUITE_UPDATES',
        keywords: ['auto update'],
        isDesktopOnly: true,
    },
    AutoEject: { titleId: 'TR_AUTO_EJECT', keywords: ['forget', 'remember'] },
    MevProtection: { titleId: 'TR_MEV', keywords: ['ethereum', 'front-running'] },
    NetworkReserve: { titleId: 'TR_NETWORK_RESERVE', keywords: ['fees'] },
    DustPhishing: {
        titleId: 'TR_DUST_PHISHING_PROTECTION',
        keywords: ['scam', 'address poisoning', 'spam'],
    },

    BackupRecoverySeed: {
        titleId: 'TR_BACKUP_RECOVERY_SEED',
        keywords: ['wallet backup', 'seed', 'recovery'],
    },
    CheckRecoverySeed: { titleId: 'TR_CHECK_RECOVERY_SEED', keywords: ['dry run', 'backup'] },
    FirmwareVersion: {
        titleId: 'TR_GLOBAL_SEARCH_SETTING_FIRMWARE_VERSION',
        keywords: ['update', 'upgrade'],
    },
    FirmwareType: {
        titleId: 'TR_GLOBAL_SEARCH_SETTING_FIRMWARE_TYPE',
        keywords: ['bitcoin-only', 'universal'],
    },
    PinProtection: {
        titleId: 'TR_DEVICE_SETTINGS_PIN_PROTECTION_TITLE',
        keywords: ['security', 'code'],
    },
    ChangePin: { titleId: 'TR_DEVICE_SETTINGS_CHANGE_PIN_TITLE', keywords: ['security'] },
    WipeCode: { titleId: 'TR_DEVICE_SETTINGS_WIPE_CODE_TITLE', keywords: ['self-destruct'] },
    Passphrase: {
        titleId: 'TR_DEVICE_SETTINGS_PASSPHRASE_TITLE',
        keywords: ['hidden wallet', 'security'],
    },
    SafetyChecks: { titleId: 'TR_DEVICE_SETTINGS_SAFETY_CHECKS_TITLE' },
    DeviceLabel: { titleId: 'TR_DEVICE_SETTINGS_DEVICE_LABEL', keywords: ['name', 'rename'] },
    Homescreen: {
        titleId: 'TR_DEVICE_SETTINGS_HOMESCREEN_TITLE',
        keywords: ['homescreen', 'background', 'image'],
    },
    DisplayRotation: { titleId: 'TR_DEVICE_SETTINGS_DISPLAY_ROTATION', keywords: ['screen'] },
    Autolock: { titleId: 'TR_DEVICE_SETTINGS_AUTO_LOCK', keywords: ['timeout', 'lock'] },
    WipeDevice: {
        titleId: 'TR_GLOBAL_SEARCH_SETTING_WIPE_DEVICE',
        keywords: ['factory reset', 'erase'],
    },
    CustomFirmware: { titleId: 'TR_DEVICE_SETTINGS_CUSTOM_FIRMWARE_TITLE' },
};

const getSettingsSection = (anchor: string): SettingsSection | undefined => {
    if (anchor.startsWith('@general-settings/')) return 'general-settings';
    if (anchor.startsWith('@device-settings/')) return 'device-settings';
    if (anchor.startsWith('@coin-settings/')) return 'coin-settings';

    return undefined;
};

export const buildSettingSearchItems = (
    state: SettingSearchItemsState,
    translationString: TranslationFunction,
): GlobalSearchItem[] => {
    const isDeviceSelected = selectIsAnyDeviceSelected(state);
    const isDesktopApp = isDesktop();
    const availableSections = typedObjectKeys(SECTION_TITLES).filter(
        section => section !== 'device-settings' || isDeviceSelected,
    );

    const sections = availableSections.map((section): GlobalSearchItem => ({
        id: `settings:${section}`,
        section: 'settings',
        title: translationString(SECTION_TITLES[section]),
        keywords: SECTION_KEYWORDS[section],
        icon: { type: 'icon', icon: SECTION_ICONS[section] },
        target: { type: 'route', payload: { routeName: mapAnchorToRoute[section] } },
    }));

    const connectedApps: GlobalSearchItem = {
        id: 'settings:connected-apps',
        section: 'settings',
        title: translationString('TR_CONNECTED_APPS'),
        keywords: ['walletconnect', 'dapps'],
        icon: { type: 'icon', icon: PlugsConnectedIcon },
        target: { type: 'route', payload: { routeName: 'settings-connected-apps' } },
    };

    const settings = typedObjectKeys(SEARCHABLE_SETTINGS).flatMap(
        (anchorName): GlobalSearchItem[] => {
            const setting = SEARCHABLE_SETTINGS[anchorName];
            const anchor = SettingsAnchor[anchorName];
            const section = getSettingsSection(anchor);

            if (
                setting === undefined ||
                section === undefined ||
                !availableSections.includes(section) ||
                (setting.isDesktopOnly && !isDesktopApp)
            ) {
                return [];
            }

            return [
                {
                    id: `setting:${anchor}`,
                    section: 'settings',
                    title: translationString(setting.titleId),
                    hint: { type: 'text', text: translationString(SECTION_TITLES[section]) },
                    keywords: setting.keywords,
                    icon: { type: 'icon', icon: SECTION_ICONS[section] },
                    target: {
                        type: 'route',
                        payload: { routeName: mapAnchorToRoute[section], anchor },
                    },
                },
            ];
        },
    );

    return [...sections, ...(isDeviceSelected ? [connectedApps] : []), ...settings];
};
