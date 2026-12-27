import { type PayloadAction } from '@reduxjs/toolkit';

import { type SuiteThemeVariant } from '@suite/desktop-app-api';
import type { ExperimentalFeature } from '@suite/experimental';
import { type EarnYieldWorkerBaseUrl } from '@suite-common/earn-stablecoin-defs';
import { type EarnStakingWorkerBaseUrl } from '@suite-common/earn-staking-api';
import { type Locale } from '@suite-common/locale';
import { type OAuthServerEnvironment } from '@suite-common/metadata-types';
import type { TradeServerEnvironment } from '@suite-common/trading';
import type { DefinitionsChannel } from '@trezor/connect-common';
import { isWeb } from '@trezor/env-utils';
import {
    type ActionTypesDep,
    type ReducersDep,
    createSliceWithExtraDeps,
} from '@trezor/redux-utils';

import { SIDEBAR_WIDTH_NUMERIC } from './suiteConstants';

/**
 * String identifiers used by the debug transport switcher UI.
 */
export type DebugTransport =
    'BridgeTransport' | 'NodeUsbTransport' | 'UdpTransport' | 'WebUsbTransport';

export interface DebugModeOptions {
    tradeServerEnvironment?: TradeServerEnvironment;
    earnYieldWorkerBaseUrl?: EarnYieldWorkerBaseUrl;
    earnStakingWorkerBaseUrl?: EarnStakingWorkerBaseUrl;
    oauthServerEnvironment?: OAuthServerEnvironment;
    transports: DebugTransport[];
    isUnlockedBootloaderAllowed: boolean;
    showConnectLogs: boolean;
    definitionsChannel?: DefinitionsChannel;
    isN4w1BackupEnabled: boolean;
    showTranslationKeys: boolean;
    isAppsEmbeddingEnabled: boolean;
}

/**
 * What the user chose for one multi-chain account. Suite Sync carries it between computers when
 * it is on for the wallet; this copy is what Suite reads while it is off, and what waits to be
 * uploaded.
 */
export type MultichainAccountPreferences = {
    deviceState: string;
    index: number;
    name?: string;
    icon?: string;
    colour?: string;
    isArchived?: boolean;
    isCreatedByUser?: boolean;
    addedNetworkSymbols?: string[];
    hiddenNetworkSymbols?: string[];
    disabledAccountTypes?: string[];
    /** Changed while Suite Sync could not be written to, so this copy is the newer one. */
    isPendingSync?: boolean;
};

export type UpdateMultichainAccountPayload = {
    id: string;
    preferences: MultichainAccountPreferences;
};

export interface AutodetectSettings {
    language: boolean;
    theme: boolean;
}

export interface SuiteSettingsState {
    theme: {
        variant: Exclude<SuiteThemeVariant, 'system'>;
    };
    language: Locale;
    torOnionLinks: boolean;
    isDesktopSuitePromoHidden: boolean;
    debug: DebugModeOptions;
    autodetect: AutodetectSettings;
    enabledSecurityChecks: {
        deviceAuthenticity: boolean;
        entropy: boolean;
        firmwareRevision: boolean;
        firmwareHash: boolean;
        deviceMeta: boolean;
    };
    experimental?: ExperimentalFeature[];
    isTestnetNetworksEnabled: boolean;
    isNftSectionEnabled: boolean;
    sidebarWidth: number;
    isCoinsFilterVisible: boolean;
    suiteSyncRelayUrl: string | null;
    autoEject: boolean;
    multichainAccounts?: Record<string, MultichainAccountPreferences>;
    /** Wallets whose owner has seen how their accounts were grouped into multi-chain accounts. */
    multichainIntroSeenBy?: string[];
}

export type SuiteSettingsRootState = {
    suiteSettings: SuiteSettingsState;
};

export type SuiteSettingsSliceDeps = ActionTypesDep<'storageLoad'> &
    ReducersDep<'storageLoadSuiteSettings'>;

export const suiteSettingsInitialState: SuiteSettingsState = {
    theme: {
        variant: 'light',
    },
    language: 'en-US',
    torOnionLinks: isWeb(),
    isDesktopSuitePromoHidden: false,
    enabledSecurityChecks: {
        deviceAuthenticity: true,
        entropy: true,
        firmwareRevision: true,
        firmwareHash: true,
        deviceMeta: true,
    },
    debug: {
        tradeServerEnvironment: undefined,
        earnYieldWorkerBaseUrl: undefined,
        earnStakingWorkerBaseUrl: undefined,
        transports: [],
        isUnlockedBootloaderAllowed: false,
        showConnectLogs: false,
        isN4w1BackupEnabled: false,
        showTranslationKeys: false,
        isAppsEmbeddingEnabled: false,
    },
    autodetect: {
        language: true,
        theme: true,
    },
    isTestnetNetworksEnabled: false,
    isNftSectionEnabled: false,
    sidebarWidth: SIDEBAR_WIDTH_NUMERIC,
    isCoinsFilterVisible: false,
    suiteSyncRelayUrl: null,
    autoEject: false,
};

const suiteSettingsSlice = createSliceWithExtraDeps({
    name: 'suiteSettings',
    initialState: suiteSettingsInitialState,
    reducers: {
        setLanguage: (state: SuiteSettingsState, { payload }: PayloadAction<Locale>) => {
            state.language = payload;
        },
        setDebugMode: (
            state: SuiteSettingsState,
            { payload }: PayloadAction<Partial<DebugModeOptions>>,
        ) => {
            state.debug = { ...state.debug, ...payload };
        },
        setExperimentalFeatures: (
            state: SuiteSettingsState,
            { payload }: PayloadAction<ExperimentalFeature[] | undefined>,
        ) => {
            state.experimental = payload;
        },
        setIsTestnetNetworksEnabled: (
            state: SuiteSettingsState,
            { payload }: PayloadAction<boolean>,
        ) => {
            state.isTestnetNetworksEnabled = payload;
        },
        setIsNftSectionEnabled: (
            state: SuiteSettingsState,
            { payload }: PayloadAction<boolean>,
        ) => {
            state.isNftSectionEnabled = payload;
        },
        setTheme: (
            state: SuiteSettingsState,
            { payload }: PayloadAction<SuiteSettingsState['theme']['variant']>,
        ) => {
            state.theme.variant = payload;
        },
        setAutodetect: (
            state: SuiteSettingsState,
            { payload }: PayloadAction<Partial<AutodetectSettings>>,
        ) => {
            state.autodetect = { ...state.autodetect, ...payload };
        },
        setSidebarWidth: (state: SuiteSettingsState, { payload }: PayloadAction<number>) => {
            state.sidebarWidth = payload;
        },
        setIsCoinsFilterVisible: (
            state: SuiteSettingsState,
            { payload }: PayloadAction<boolean>,
        ) => {
            state.isCoinsFilterVisible = payload;
        },
        setOnionLinks: (state: SuiteSettingsState, { payload }: PayloadAction<boolean>) => {
            state.torOnionLinks = payload;
        },
        toggleDeviceAuthenticityCheck: (
            state: SuiteSettingsState,
            { payload }: PayloadAction<boolean>,
        ) => {
            state.enabledSecurityChecks.deviceAuthenticity = payload;
        },
        toggleFirmwareRevisionCheck: (
            state: SuiteSettingsState,
            { payload }: PayloadAction<boolean>,
        ) => {
            state.enabledSecurityChecks.firmwareRevision = payload;
        },
        toggleFirmwareHashCheck: (
            state: SuiteSettingsState,
            { payload }: PayloadAction<boolean>,
        ) => {
            state.enabledSecurityChecks.firmwareHash = payload;
        },
        toggleEntropyCheck: (state: SuiteSettingsState, { payload }: PayloadAction<boolean>) => {
            state.enabledSecurityChecks.entropy = payload;
        },
        updateMultichainAccount: (
            state: SuiteSettingsState,
            { payload }: PayloadAction<UpdateMultichainAccountPayload>,
        ) => {
            state.multichainAccounts = {
                ...state.multichainAccounts,
                [payload.id]: payload.preferences,
            };
        },
        markMultichainIntroSeen: (
            state: SuiteSettingsState,
            { payload }: PayloadAction<string>,
        ) => {
            state.multichainIntroSeenBy = [
                ...new Set([...(state.multichainIntroSeenBy ?? []), payload]),
            ];
        },
        toggleDeviceMetaChecks: (
            state: SuiteSettingsState,
            { payload }: PayloadAction<boolean>,
        ) => {
            state.enabledSecurityChecks.deviceMeta = payload;
        },
    },
    extraReducers: (builder, extra: SuiteSettingsSliceDeps) => {
        builder.addCase(extra.actionTypes.storageLoad, extra.reducers.storageLoadSuiteSettings);
    },
});

export const suiteSettingsActions = suiteSettingsSlice.actions;
export const prepareSuiteSettingsReducer = suiteSettingsSlice.prepareReducer;
