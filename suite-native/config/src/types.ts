export type LaunchArguments = {
    detoxURLBlacklistRegex?: string;
    DTXDisableMainRunLoopSync?: boolean;
    disableBridge?: boolean;
    bridgePort?: number;
    isDebugKeysAllowed?: boolean;
    isTradingBuyEnabled?: boolean;
    isTradingExchangeEnabled?: boolean;
    isTradingSellEnabled?: boolean;
    isTradingConciergeEnabled?: boolean;
    areDebugOnlyNetworksEnabled?: boolean;
    areExperimentalOnlyNetworksEnabled?: boolean;
    preloadedState?: string; // stringified object
    messageSystemConfigJws?: string;
    isFirmwareUpdateEnabled?: boolean;
    isTradingDebugEnabled?: boolean;
    isN4w1BackupEnabled?: boolean;
};
