import { type Analytics } from '@trezor/analytics-uploader';

import { type AnalyticsSharedEvents } from './analyticsEvents';

export { type AnalyticsSharedEvents } from './analyticsEvents';
export { type AssetTableFrom } from './assetTableAttributes';
export {
    type EarnDeviceStatus,
    deviceStatusAttribute,
    getEarnDeviceStatus,
} from './earnAttributes';
export type {
    AnalyticsPlatform,
    AppVersion,
    AttributeDef,
    EventDef,
    EventInstance,
    EventStatus,
} from './eventDefinition';
export { EVENT_STATUSES } from './eventDefinition';
export { ANALYTICS_ALLOWED_DOMAINS, validateAnalyticsEventName } from './eventNameValidation';
export type { ValidateEventNameError } from './eventNameValidation';

export * as events from './events';
export {
    type DeviceTutorialResult,
    type DeviceTutorialSource,
} from './events/deviceLaunchTutorialEvent';
export { type DeviceOnboardingStepName } from './events/onboardingStepViewedEvent';
export { promoDashboardBannerEvent } from './events/promoDashboardBannerEvent';
export { type ReceiveEntryInteractionAction } from './events/receiveEntryInteractionEvent';

export type AnalyticsDep = {
    analytics: Analytics<AnalyticsSharedEvents>;
};

export {
    transactionCreatedEvent,
    type TransactionCreatedEventAction,
} from './events/transactionCreatedEvent';

export { transactionCancelEvent } from './events/transactionCancelEvent';
export { getTransactionCreatedEventPayload } from './utils/getTransactionCreatedEventPayload';

export { type FeeEstimationFailure } from './events/yieldInteractionEvent';
export { yieldEarnEntryEvent } from './events/yieldEarnEntryEvent';
export { earnTilePressedEvent } from './events/earnTilePressedEvent';
export {
    NAVIGATE_FLOW_FROM,
    navigateFlowEvent,
    type NavigateFlowFrom,
    type NavigateFlowType,
} from './events/navigateFlowEvent';
export { stakingNavigateEvent, type StakingNavigateFrom } from './events/stakingNavigateEvent';
export { stakingStakeEvent, type StakingStakeStep } from './events/stakingStakeEvent';
export { stakingUnstakeEvent, type StakingUnstakeStep } from './events/stakingUnstakeEvent';
export { stakingClaimEvent, type StakingClaimStep } from './events/stakingClaimEvent';

export { appFormPercentButtonsEvent } from './events/appFormPercentButtonsEvent';
export { tradingAmountLimitFillEvent } from './events/tradingAmountLimitFillEvent';
export { assetsTimeframeChangeEvent } from './events/assetsTimeframeChangeEvent';
export { assetsTransactionDetailEvent } from './events/assetsTransactionDetailEvent';
export { assetsActionsEvent } from './events/assetsActionsEvent';
export {
    COPY_TO_CLIPBOARD_TYPE_BY_ADDRESS_TYPE,
    appCopyToClipboardEvent,
    type AppCopyToClipboardFrom,
} from './events/appCopyToClipboardEvent';
export { appExternalLinkEvent } from './events/appExternalLinkEvent';
export { dashboardAssetListMenuEvent } from './events/dashboardAssetListMenuEvent';
export { dashboardNftsEvent } from './events/dashboardNftsEvent';
export { dashboardAssetTableEvent } from './events/dashboardAssetTableEvent';
