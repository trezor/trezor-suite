import { type PayloadAction } from '@reduxjs/toolkit';

import {
    type AssetPriceChartRange,
    INITIAL_ASSET_PRICE_CHART_RANGE,
} from '@suite-common/price-chart';
import { DEVICE } from '@trezor/connect';
import {
    type ActionTypesDep,
    type ReducersDep,
    createSliceWithExtraDeps,
} from '@trezor/redux-utils';
import { typedObjectFromEntries } from '@trezor/utils';

import { NewContentIndicatorId } from './flagsConstants';

export type FlagsState = {
    initialRun: boolean;
    taprootBannerClosed: boolean;
    firmwareTypeBannerClosed: boolean;
    discreetModeCompleted: boolean;
    securityStepsHidden: boolean;
    dashboardGraphHidden: boolean;
    dashboardAssetsGridMode: boolean;
    assetPriceChartRange: AssetPriceChartRange;
    showTEXDashboardPromoBanner: boolean;
    showTS7DashboardPromoBanner: boolean;
    showDefiYieldDashboardPromoBanner: boolean;
    showETHVaultDashboardPromoBanner: boolean;
    showTradingExperienceDashboardPromoBanner: boolean;
    showBFH26TS7AccessoryPackDashboardPromoBanner: boolean;
    showBFH26KeepMetalDashboardPromoBanner: boolean;
    showBFH26TS3GiftDashboardPromoBanner: boolean;
    showBFH26TS3BackupDashboardPromoBanner: boolean;
    showBFH26TS7CompleteKitDashboardPromoBanner: boolean;
    showBFH26EGiftCardDashboardPromoBanner: boolean;
    showBFH26TS7UpgradeDashboardPromoBanner: boolean;
    showOnboardingFeedbackBanner: boolean;
    showSettingsDesktopAppPromoBanner: boolean;
    activateAssetsBannerClosed: boolean;
    addAccountNetworksBannerClosed: boolean;
    stakeEthBannerClosed: boolean;
    earnEthBannerClosed: boolean;
    closedTokenYieldBanners: Partial<Record<string, true>>;
    stakeSolBannerClosed: boolean;
    stakeCardanoBannerClosed: boolean;
    stakeTronBannerClosed: boolean;
    showDashboardStakingPromoBanner: boolean;
    suspiciousTransactionsTooltipClosed: boolean;
    showUnhideTokenModal: boolean;
    showCopyAddressModal: boolean;
    enableAutoupdateOnNextRun: boolean;
    showBluetoothDebugInfo: boolean;
    isReferAFriendEnabled: boolean;
    stellarLimitedHistoryBannerClosed: boolean;
    /** Keyed by account key: the warning is per account, so the dismissal must be too. */
    closedKeyExposureBanners: Partial<Record<string, true>>;
    solanaLimitedHistoryBannerClosed: boolean;
    hasSeenDisconnectTooltip: boolean;
    showNoDeviceEshopSidebarBanner: boolean;
    areNoDeviceEshopBannersDisabled: boolean;
    seenNewContentIndicators: Partial<Record<NewContentIndicatorId, true>>;
};

export type FlagsRootState = { flags: FlagsState };

export type BooleanFlagKey = {
    [Key in keyof FlagsState]: FlagsState[Key] extends boolean ? Key : never;
}[keyof FlagsState];

export type FlagsSliceDeps = ActionTypesDep<'storageLoad'> & ReducersDep<'storageLoadFlags'>;

export const flagsInitialState: FlagsState = {
    initialRun: true,
    discreetModeCompleted: false,
    taprootBannerClosed: false,
    firmwareTypeBannerClosed: false,
    securityStepsHidden: false,
    dashboardGraphHidden: false,
    dashboardAssetsGridMode: true,
    assetPriceChartRange: INITIAL_ASSET_PRICE_CHART_RANGE,
    showTEXDashboardPromoBanner: true,
    showTS7DashboardPromoBanner: true,
    showDefiYieldDashboardPromoBanner: true,
    showETHVaultDashboardPromoBanner: true,
    showTradingExperienceDashboardPromoBanner: true,
    showBFH26TS7AccessoryPackDashboardPromoBanner: true,
    showBFH26KeepMetalDashboardPromoBanner: true,
    showBFH26TS3GiftDashboardPromoBanner: true,
    showBFH26TS3BackupDashboardPromoBanner: true,
    showBFH26TS7CompleteKitDashboardPromoBanner: true,
    showBFH26EGiftCardDashboardPromoBanner: true,
    showBFH26TS7UpgradeDashboardPromoBanner: true,
    showOnboardingFeedbackBanner: false,
    showSettingsDesktopAppPromoBanner: true,
    activateAssetsBannerClosed: false,
    addAccountNetworksBannerClosed: false,
    stakeEthBannerClosed: false,
    earnEthBannerClosed: false,
    closedTokenYieldBanners: {},
    stakeSolBannerClosed: false,
    stakeCardanoBannerClosed: false,
    stakeTronBannerClosed: false,
    showDashboardStakingPromoBanner: true,
    suspiciousTransactionsTooltipClosed: false,
    showCopyAddressModal: true,
    showUnhideTokenModal: true,
    enableAutoupdateOnNextRun: false,
    showBluetoothDebugInfo: false,
    isReferAFriendEnabled: false,
    stellarLimitedHistoryBannerClosed: false,
    closedKeyExposureBanners: {},
    solanaLimitedHistoryBannerClosed: false,
    hasSeenDisconnectTooltip: false,
    showNoDeviceEshopSidebarBanner: true,
    areNoDeviceEshopBannersDisabled: false,
    // In a fresh Suite, all content is new, so we don't need to distinguish individual features as "new" → mark all as seen.
    // See the unit test, which specifies this behavior.
    seenNewContentIndicators: typedObjectFromEntries(
        Object.values(NewContentIndicatorId).map(indicatorId => [indicatorId, true] as const),
    ),
};

const flagsSlice = createSliceWithExtraDeps({
    name: 'flags',
    initialState: flagsInitialState,
    reducers: {
        setFlag: (
            state: FlagsState,
            { payload }: PayloadAction<{ key: BooleanFlagKey; value: boolean }>,
        ) => {
            state[payload.key] = payload.value;
        },
        closeTokenYieldBanner: (state: FlagsState, { payload }: PayloadAction<string>) => {
            state.closedTokenYieldBanners[payload] = true;
        },
        closeKeyExposureBanner: (state: FlagsState, { payload }: PayloadAction<string>) => {
            state.closedKeyExposureBanners[payload] = true;
        },
        setAssetPriceChartRange: (
            state: FlagsState,
            { payload }: PayloadAction<AssetPriceChartRange>,
        ) => {
            state.assetPriceChartRange = payload;
        },
        markNewContentIndicatorAsSeen: (
            state: FlagsState,
            { payload }: PayloadAction<NewContentIndicatorId>,
        ) => {
            state.seenNewContentIndicators[payload] = true;
        },
        setNewContentIndicatorSeen: (
            state: FlagsState,
            { payload }: PayloadAction<{ indicatorId: NewContentIndicatorId; isSeen: boolean }>,
        ) => {
            if (payload.isSeen) {
                state.seenNewContentIndicators[payload.indicatorId] = true;
            } else {
                delete state.seenNewContentIndicators[payload.indicatorId];
            }
        },
    },
    extraReducers: (builder, extra: FlagsSliceDeps) => {
        builder
            .addCase(extra.actionTypes.storageLoad, extra.reducers.storageLoadFlags)
            .addCase(DEVICE.CONNECT, state => {
                state.areNoDeviceEshopBannersDisabled = true;
            })
            .addCase(DEVICE.CONNECT_UNACQUIRED, state => {
                state.areNoDeviceEshopBannersDisabled = true;
            });
    },
});

export const {
    closeKeyExposureBanner,
    closeTokenYieldBanner,
    markNewContentIndicatorAsSeen,
    setAssetPriceChartRange,
    setFlag,
    setNewContentIndicatorSeen,
} = flagsSlice.actions;
export const flagsActions = flagsSlice.actions;
export const prepareFlagsReducer = flagsSlice.prepareReducer;

export const selectFlags = (state: FlagsRootState) => state.flags;
export const selectIsTokenYieldBannerClosed = (state: FlagsRootState, bannerKey: string) =>
    state.flags.closedTokenYieldBanners[bannerKey] === true;
// This banner renders on every account page, so the selector has to tolerate a flags slice that
// predates the record (persisted blobs and hand-built test stores alike).
export const selectIsKeyExposureBannerClosed = (state: FlagsRootState, accountKey: string) =>
    state.flags.closedKeyExposureBanners?.[accountKey] === true;
export const selectAssetPriceChartRange = (state: FlagsRootState) =>
    state.flags.assetPriceChartRange;
export const selectIsReferAFriendEnabled = (state: FlagsRootState) =>
    state.flags.isReferAFriendEnabled;
export const selectIsTEXDashboardPromoBannerShown = (state: FlagsRootState) =>
    state.flags.showTEXDashboardPromoBanner;
export const selectIsTS7DashboardPromoBannerShown = (state: FlagsRootState) =>
    state.flags.showTS7DashboardPromoBanner;
export const selectIsDefiYieldDashboardPromoBannerShown = (state: FlagsRootState) =>
    state.flags.showDefiYieldDashboardPromoBanner;
export const selectIsETHVaultDashboardPromoBannerShown = (state: FlagsRootState) =>
    state.flags.showETHVaultDashboardPromoBanner;
export const selectIsTradingExperienceDashboardPromoBannerShown = (state: FlagsRootState) =>
    state.flags.showTradingExperienceDashboardPromoBanner;
export const selectIsOnboardingFeedbackBannerShown = (state: FlagsRootState) =>
    state.flags.showOnboardingFeedbackBanner;
export const selectIsSettingsDesktopAppPromoBannerShown = (state: FlagsRootState) =>
    state.flags.showSettingsDesktopAppPromoBanner;
export const selectIsActivateAssetsBannerClosed = (state: FlagsRootState) =>
    state.flags.activateAssetsBannerClosed;
export const selectIsAddAccountNetworksBannerClosed = (state: FlagsRootState) =>
    state.flags.addAccountNetworksBannerClosed;
export const selectIsUnhideTokenModalShown = (state: FlagsRootState) =>
    state.flags.showUnhideTokenModal;
export const selectIsCopyAddressModalShown = (state: FlagsRootState) =>
    state.flags.showCopyAddressModal;
export const selectIsNoDeviceEshopSidebarBannerShown = (state: FlagsRootState) =>
    state.flags.showNoDeviceEshopSidebarBanner;
export const selectAreNoDeviceEshopBannersDisabled = (state: FlagsRootState) =>
    state.flags.areNoDeviceEshopBannersDisabled;
export const selectHasSeenDisconnectTooltip = (state: FlagsRootState) =>
    state.flags.hasSeenDisconnectTooltip;
export const selectIsNewContentIndicatorVisible =
    (indicatorId: NewContentIndicatorId) => (state: FlagsRootState) =>
        state.flags.seenNewContentIndicators[indicatorId] !== true;
