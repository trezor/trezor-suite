export enum RootStackRoutes {
    AppTabs = 'AppTabs',
    AccountDetailStack = 'AccountDetailStack',
    AccountOverview = 'AccountOverview',
    AssetsStack = 'AssetsStack',
    OnboardingStack = 'OnboardingStack',
    DeviceOnboardingStack = 'DeviceOnboardingStack',
    AccountsImport = 'AccountsImport',
    AuthorizeDeviceStack = 'AuthorizeDeviceStack',
    StakingManagement = 'StakingManagement',
    YieldVaultDetail = 'YieldVaultDetail',
    HowStakeWorksScreen = 'HowStakeWorksScreen',
    YieldNavigator = 'YieldNavigator',
    WrappedNativeTokenNavigator = 'WrappedNativeTokenNavigator',
    StakingForm = 'StakingForm',
    EarnConsents = 'EarnConsents',
    StakingTransactionDataReview = 'StakingTransactionDataReview',
    StakingTransactionComplete = 'StakingTransactionComplete',
    StakingClaimReview = 'StakingClaimReview',
    DevUtils = 'DevUtils',
    MessageSystemManager = 'MessageSystemManager',
    MessageSystemExperiments = 'MessageSystemExperiments',
    AppsEmbedding = 'AppsEmbedding',
    // Route names are reported to analytics (screen change events) and Sentry (route tag, breadcrumbs);
    // keep the original values so existing dashboards and filters still match.
    SignVerify = 'SignAndVerify',
    SignVerifyStack = 'SignAndVerifyStack',
    TransactionDetailStack = 'TransactionDetailStack',
    ReceiveStack = 'ReceiveStack',
    SendStack = 'SendStack',
    DeviceSettingsStack = 'DeviceSettingsStack',
    AddCoinAccountStack = 'AddCoinAccountStack',
    ConnectPopup = 'ConnectPopup',
    ConnectPermissions = 'ConnectPermissions',
    WalletConnectSessionPopup = 'WalletConnectSessionPopup',
    WalletConnectSwitchAccount = 'WalletConnectSwitchAccount',
    WalletConnectPair = 'WalletConnectPair',
    SettingsScreenStack = 'SettingsScreenStack',
    DeviceCompromisedModal = 'DeviceCompromisedModal',
    BackupFailedModal = 'BackupFailedModal',
    BootloaderMode = 'BootloaderMode',
    TradingLocationModal = 'TradingLocationModal',
    Storybook = 'Storybook',
    PassphraseStack = 'PassphraseStack',
    StellarManageTokenStack = 'StellarManageTokenStack',
    FeatureFeedbackModal = 'FeatureFeedbackModal',
    UnstakeFlow = 'UnstakeFlow',
    TradingStack = 'TradingStack',
    ActivityCenterStack = 'ActivityCenterStack',
    ReferAFriendStack = 'ReferAFriendStack',
}

// TODO: Move AccountSettings to the root stack next to AccountOverview and remove this stack (https://github.com/trezor/trezor-suite/issues/35820).
export enum AccountDetailStackRoutes {
    AccountSettings = 'AccountSettings',
}

export enum AssetsStackRoutes {
    AssetDetail = 'AssetDetail',
    HiddenTokens = 'HiddenTokens',
}

export enum ActivityCenterStackRoutes {
    ActivityCenter = 'ActivityCenter',
}

export enum AppTabsRoutes {
    HomeStack = 'HomeStack',
    AccountsStack = 'AccountsStack',
    Trading = 'Trading',
    EarnStack = 'EarnStack',
    Settings = 'Settings',
}

export enum OnboardingStackRoutes {
    Welcome = 'Welcome',
    AnalyticsConsent = 'AnalyticsConsent',
    Biometrics = 'Biometrics',
    TradingLocation = 'TradingLocation',
}

export enum DeviceOnboardingStackRoutes {
    DeviceDisconnected = 'DeviceDisconnected',
    DeviceVisualCheck = 'DeviceVisualCheck',
    SuspiciousDevice = 'SuspiciousDevice',
    PackagingVisualCheck = 'PackagingVisualCheck',
    FirmwareInfo = 'FirmwareInfo',
    ConfirmFirmwareUpdate = 'ConfirmFirmwareUpdate',
    FirmwareInstallation = 'FirmwareInstallation',
    ThpPairingInfo = 'ThpPairingInfo',
    ThpConfirmation = 'ThpConfirmation',
    ThpCodeEntry = 'ThpCodeEntry',
    ThpPairingSuccess = 'ThpPairingSuccess',
    DeviceAuthenticity = 'DeviceAuthenticity',
    DeviceAuthenticitySuccess = 'DeviceAuthenticitySuccess',
    DeviceTutorial = 'DeviceTutorial',
    CreateOrRecoverCrossroads = 'CreateOrRecoverCrossroads',
    CreateWalletLoading = 'CreateWalletLoading',
    WalletBackupTutorial = 'WalletBackupTutorial',
    WalletBackupRecap = 'WalletBackupRecap',
    WalletCreation = 'WalletCreation',
    WalletCreatedSuccess = 'WalletCreatedSuccess',
    RecoveryInstructions = 'RecoveryInstructions',
    WalletRecovery = 'WalletRecovery',
    WalletRecoveryRecap = 'WalletRecoveryRecap',
    CreatePin = 'CreatePin',
    Congratulations = 'Congratulations',
}

export enum AccountsImportStackRoutes {
    SelectNetwork = 'SelectNetwork',
    XpubScan = 'XpubScan',
    AccountImportLoading = 'AccountImportLoading',
    AccountImportSummary = 'AccountImportSummary',
}

export enum DeviceSettingsStackRoutes {
    DeviceSettings = 'DeviceSettings',
    DeviceNameStack = 'DeviceNameStack',
    DeviceFirmware = 'DeviceFirmware',
    FirmwareUpdateStack = 'FirmwareUpdateStack',
    FirmwareLanguageStack = 'FirmwareLanguageStack',
    DeviceConnection = 'DeviceConnection',
    DeviceAutoConnectStack = 'DeviceAutoConnectStack',
    ForgetDevice = 'ForgetDevice',
    ForgetDeviceStack = 'ForgetDeviceStack',
    DevicePinProtection = 'DevicePinProtection',
    DevicePinProtectionStack = 'DevicePinProtectionStack',
    DeviceBackupAndPassphrase = 'DeviceBackupAndPassphrase',
    DeviceCheckBackupStack = 'DeviceCheckBackupStack',
    DevicePassphraseStack = 'DevicePassphraseStack',
    DeviceAuthenticity = 'DeviceAuthenticity',
    DeviceAuthenticityStack = 'DeviceAuthenticityStack',
    WipeDevice = 'WipeDevice',
    WipeDeviceStack = 'WipeDeviceStack',
    DeviceTutorial = 'DeviceTutorial',
    DeviceTutorialStack = 'DeviceTutorialStack',
}

export enum DeviceNameStackRoutes {
    DeviceConnectionGuard = 'DeviceConnectionGuard',
    DeviceName = 'DeviceName',
    ContinueOnTrezor = 'ContinueOnTrezor',
    DeviceNameLoadingScreen = 'DeviceNameLoadingScreen',
}

export enum FirmwareUpdateStackRoutes {
    DeviceConnectionGuard = 'DeviceConnectionGuard',
    ConfirmFirmwareUpdate = 'ConfirmFirmwareUpdate',
    FirmwareInstallation = 'FirmwareInstallation',
    ThpConfirmation = 'ThpConfirmation',
}

export enum FirmwareLanguageStackRoutes {
    DeviceConnectionGuard = 'DeviceConnectionGuard',
    ConfirmLanguageChange = 'ConfirmLanguageChange',
}

export enum DeviceAutoConnectStackRoutes {
    DeviceConnectionGuard = 'DeviceConnectionGuard',
    ConfirmAutoConnect = 'ConfirmAutoConnect',
}

export enum ForgetDeviceStackRoutes {
    ForgetDeviceConfirmation = 'ForgetDeviceConfirmation',
    ForgetDeviceGuide = 'ForgetDeviceGuide',
    ForgetDeviceFinish = 'ForgetDeviceFinish',
}

export enum DevicePinProtectionStackRoutes {
    DeviceConnectionGuard = 'DeviceConnectionGuard',
    ContinueOnTrezor = 'ContinueOnTrezor',
    EnterCurrentPin = 'EnterCurrentPin',
    EnterNewPin = 'EnterNewPin',
    ConfirmNewPin = 'ConfirmNewPin',
}

export enum DeviceCheckBackupStackRoutes {
    UnsupportedModel = 'UnsupportedModel',
    DeviceConnectionGuard = 'DeviceConnectionGuard',
    CheckBackupTutorial = 'CheckBackupTutorial',
    CheckBackup = 'CheckBackup',
    CheckBackupSuccess = 'CheckBackupSuccess',
    CheckBackupRecap = 'CheckBackupRecap',
    CheckBackupFail = 'CheckBackupFail',
    CheckBackupSupport = 'CheckBackupSupport',
}

export enum DevicePassphraseStackRoutes {
    DeviceConnectionGuard = 'DeviceConnectionGuard',
    ContinueOnTrezor = 'ContinueOnTrezor',
}

export enum DeviceAuthenticityStackRoutes {
    DeviceConnectionGuard = 'DeviceConnectionGuard',
    AuthenticityCheck = 'AuthenticityCheck',
    AuthenticitySuccess = 'AuthenticitySuccess',
}

export enum DeviceTutorialStackRoutes {
    DeviceConnectionGuard = 'DeviceConnectionGuard',
    ContinueOnTrezor = 'ContinueOnTrezor',
}

export enum WipeDeviceStackRoutes {
    DeviceConnectionGuard = 'DeviceConnectionGuard',
    ContinueOnTrezor = 'ContinueOnTrezor',
    WipeDeviceLoadingScreen = 'WipeDeviceLoadingScreen',
    FactoryReset = 'FactoryReset',
}

export enum AuthorizeDeviceStackRoutes {
    DeviceConnectionGuard = 'DeviceConnectionGuard',
    ConnectDeviceCrossroads = 'ConnectDeviceCrossroads',
    ConnectAndUnlockDevice = 'ConnectAndUnlockDevice',
    TurnOnAndUnlockDevice = 'TurnOnAndUnlockDevice',
    ConnectBluetoothDevice = 'ConnectBluetoothDevice',
    RemoveBluetoothDevice = 'RemoveBluetoothDevice',
    PinMatrix = 'PinMatrix',
    ThpConfirmation = 'ThpConfirmation',
    ThpCodeEntry = 'ThpCodeEntry',
    ConnectingDevice = 'ConnectingDevice',
    PassphraseForm = 'PassphraseForm',
    PassphraseEnterOnTrezor = 'PassphraseEnterOnTrezor',
    PassphraseConfirmOnTrezor = 'PassphraseConfirmOnTrezor',
    CoinEnablingInit = 'CoinEnablingInit',
    ContinueOnTrezor = 'ContinueOnTrezor',
}

export enum PassphraseStackRoutes {
    PassphraseForm = 'PassphraseForm',
    PassphraseLoading = 'PassphraseLoading',
    PassphraseEnterOnTrezor = 'PassphraseEnterOnTrezor',
    PassphraseConfirmOnTrezor = 'PassphraseConfirmOnTrezor',
    PassphraseRedirecting = 'PassphraseRedirecting',
    PassphraseDuplicateAlert = 'PassphraseDuplicateAlert',
    PassphraseMismatchAlert = 'PassphraseMismatchAlert',
    PassphraseEmptyWallet = 'PassphraseEmptyWallet',
    PassphraseVerifyEmptyWallet = 'PassphraseVerifyEmptyWallet',
}

export enum HomeStackRoutes {
    Home = 'Home',
}

export enum AccountsStackRoutes {
    Accounts = 'Accounts',
}

export enum SignVerifyStackRoutes {
    DeviceConnectionGuard = 'DeviceConnectionGuard',
    ContinueOnTrezor = 'ContinueOnTrezor',
}

export enum EarnStackRoutes {
    Earn = 'Earn',
    EarnAsset = 'EarnAsset',
}

export enum YieldStackRoutes {
    HowYieldWorks = 'HowYieldWorks',
    YieldConsents = 'YieldConsents',
    YieldClaim = 'YieldClaim',
    YieldClaimReview = 'YieldClaimReview',
    YieldClaimComplete = 'YieldClaimComplete',
    YieldDepositWrap = 'YieldDepositWrap',
    YieldDepositWrapReview = 'YieldDepositWrapReview',
    YieldDepositApproval = 'YieldDepositApproval',
    YieldDeposit = 'YieldDeposit',
    YieldDepositNoBalance = 'YieldDepositNoBalance',
    YieldDepositRevoke = 'YieldDepositRevoke',
    YieldWithdraw = 'YieldWithdraw',
    YieldDepositApprovalReview = 'YieldDepositApprovalReview',
    YieldDepositRevokeReview = 'YieldDepositRevokeReview',
    YieldDepositReview = 'YieldDepositReview',
    YieldWithdrawUnwrap = 'YieldWithdrawUnwrap',
    YieldWithdrawUnwrapReview = 'YieldWithdrawUnwrapReview',
    YieldWithdrawReview = 'YieldWithdrawReview',
    YieldDepositComplete = 'YieldDepositComplete',
    YieldWithdrawComplete = 'YieldWithdrawComplete',
}

export enum WrappedNativeTokenStackRoutes {
    WrapNativeToken = 'WrapNativeToken',
    WrapNativeTokenReview = 'WrapNativeTokenReview',
    WrapNativeTokenComplete = 'WrapNativeTokenComplete',
    UnwrapNativeToken = 'UnwrapNativeToken',
    UnwrapNativeTokenReview = 'UnwrapNativeTokenReview',
    UnwrapNativeTokenComplete = 'UnwrapNativeTokenComplete',
}

export enum ReceiveStackRoutes {
    ReceiveCrossroads = 'ReceiveCrossroads',
    ReceiveDiscovery = 'ReceiveDiscovery',
    ReceiveAccounts = 'ReceiveAccounts',
    ReceiveAddress = 'ReceiveAddress',
    ReceiveAddressVerification = 'ReceiveAddressVerification',
    ReceiveAddressList = 'ReceiveAddressList',
    ReceiveAddressDetail = 'ReceiveAddressDetail',
}

export enum ReceiveAddressVerificationSource {
    Pasted = 'pasted',
    Shared = 'shared',
    Verified = 'verified',
}

export enum ReceiveAddressVerificationStackRoutes {
    DeviceConnectionGuard = 'DeviceConnectionGuard',
    ContinueOnTrezor = 'ContinueOnTrezor',
}

export enum SendStackRoutes {
    SendAccounts = 'SendAccounts',
    SendOutputs = 'SendOutputs',
    SendUtxo = 'SendUtxo',
    SendDestinationTagReview = 'SendDestinationTagReview',
    SendAddressReview = 'SendAddressReview',
    SendOutputsReview = 'SendOutputsReview',
}

export enum AddCoinAccountStackRoutes {
    AddCoinAccount = 'AddCoinAccount',
    SelectAccountType = 'SelectAccountType',
    AddCoinDiscoveryFinished = 'AddCoinDiscoveryFinished',
    AddCoinDiscoveryRunning = 'AddCoinDiscoveryRunning',
}

export enum SettingsStackRoutes {
    SettingsPreferences = 'SettingsPreferences',
    SettingsPrivacy = 'SettingsPrivacy',
    SettingsViewOnly = 'SettingsViewOnly',
    SettingsSupport = 'SettingsSupport',
    SettingsAppLog = 'SettingsAppLog',
    SettingsNetworks = 'SettingsNetworks',
    SettingsNetworkBackends = 'SettingsNetworkBackends',
    SettingsSuiteSync = 'SettingsSuiteSync',
    SettingsSecurity = 'SettingsSecurity',
    SettingsAdvanced = 'SettingsAdvanced',
    SettingsDustPhishing = 'SettingsDustPhishing',
    SettingsExperimental = 'SettingsExperimental',
    TurnOffDeviceAuthenticityCheck = 'TurnOffDeviceAuthenticityCheck',
    TurnOffFirmwareAuthenticityCheck = 'TurnOffFirmwareAuthenticityCheck',
    SettingsTradingLocation = 'SettingsTradingLocation',
    SettingsTrading = 'SettingsTrading',
}

export enum TradingStackRoutes {
    TradingExchangePreview = 'TradingExchangePreview',
    TradingExchangeApproval = 'TradingExchangeApproval',
    TradingExchangeRevoke = 'TradingExchangeRevoke',
    TradingSellPreview = 'TradingSellPreview',
    TradingSellCompletion = 'TradingSellCompletion',
    TradingConfirming = 'TradingConfirming',
    TradingSellTransactionReview = 'TradingSellTransactionReview',
    TradingExchangeTransactionReview = 'TradingExchangeTransactionReview',
    TradingMyAsset = 'TradingMyAsset',
    TradingTradeableAsset = 'TradingTradeableAsset',
    ReceiveAccounts = 'ReceiveAccounts',
    TradingReceiveAddress = 'TradingReceiveAddress',
    TradingHistory = 'TradingHistory',
    TradingHistoryDetail = 'TradingHistoryDetail',
    TradingBuyPreview = 'TradingBuyPreview',
}

export enum TransactionDetailStackRoutes {
    TransactionDetail = 'TransactionDetail',
    TransactionDetailOverview = 'TransactionDetailOverview',
}

export enum StellarManageTokenStackRoutes {
    ManualTokenInput = 'ManualTokenInput',
    ActivationFee = 'ActivationFee',
    DeactivationFee = 'DeactivationFee',
}

export enum ReferAFriendStackRoutes {
    ReferAFriend = 'ReferAFriend',
    JoinReferAFriendStack = 'JoinReferAFriendStack',
}

export enum JoinReferAFriendStackRoutes {
    DeviceConnectionGuard = 'DeviceConnectionGuard',
    ContinueOnTrezor = 'ContinueOnTrezor',
}
