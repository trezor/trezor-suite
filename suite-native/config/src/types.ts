export type LaunchArguments = {
    detoxURLBlacklistRegex?: string;
    DTXDisableMainRunLoopSync?: boolean;
    isDebugKeysAllowed?: boolean;
    isTradingBuyEnabled?: boolean;
    isTradingExchangeEnabled?: boolean;
    isTradingSellEnabled?: boolean;
    isTradingConciergeEnabled?: boolean;
    areDebugOnlyNetworksEnabled?: boolean;
    areExperimentalOnlyNetworksEnabled?: boolean;
    preloadedState?: string; // stringified object
    messageSystemConfigSource?: 'local' | 'remote';
    messageSystemConfigJws?: string; // config signed by the development key, used as the local config
    isFirmwareUpdateEnabled?: boolean;
    isTradingResidenceWhitelistRequired?: boolean;
    isTradingDebugEnabled?: boolean;
    isN4w1BackupEnabled?: boolean;
};
