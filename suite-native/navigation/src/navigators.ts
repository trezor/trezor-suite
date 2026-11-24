import { type NavigatorScreenParams } from '@react-navigation/native';
import { type RequireAllOrNone } from 'type-fest';

import { type BackupType } from '@suite-common/suite-types';
import { type TokenAddress } from '@suite-common/tokens';
import { type TradingAssetOption, type TradingType } from '@suite-common/trading';
import { type AccountType } from '@suite-common/wallet-config';
import {
    type Account,
    type AccountKey,
    type AllowanceLimitType,
    type AllowanceTransactionType,
    type GeneralPrecomposedTransactionFinal,
    type XpubAddress,
} from '@suite-common/wallet-types';
import { type ExperimentalFeature } from '@suite-native/settings';
import { type AccountInfo } from '@trezor/connect';
import { type DeviceModelInternal } from '@trezor/device-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';

import {
    type AccountDetailStackRoutes,
    type AccountsImportStackRoutes,
    type AccountsStackRoutes,
    type ActivityCenterStackRoutes,
    type AddCoinAccountStackRoutes,
    type AppTabsRoutes,
    type AssetsStackRoutes,
    type AuthorizeDeviceStackRoutes,
    type DemoAccountQuestionnaireStackRoutes,
    type DeviceAuthenticityStackRoutes,
    type DeviceAutoConnectStackRoutes,
    type DeviceCheckBackupStackRoutes,
    type DeviceNameStackRoutes,
    type DeviceOnboardingStackRoutes,
    type DevicePassphraseStackRoutes,
    type DevicePinProtectionStackRoutes,
    type DeviceSettingsStackRoutes,
    type EarnStackRoutes,
    type FirmwareLanguageStackRoutes,
    type FirmwareUpdateStackRoutes,
    type ForgetDeviceStackRoutes,
    type HomeStackRoutes,
    type JoinReferAFriendStackRoutes,
    type OnboardingStackRoutes,
    type PassphraseStackRoutes,
    type ReceiveAddressVerificationSource,
    type ReceiveAddressVerificationStackRoutes,
    type ReceiveStackRoutes,
    type ReferAFriendStackRoutes,
    type RootStackRoutes,
    type SendStackRoutes,
    type SettingsStackRoutes,
    type SignVerifyStackRoutes,
    type StellarManageTokenStackRoutes,
    type TradingStackRoutes,
    type TransactionDetailStackRoutes,
    type WipeDeviceStackRoutes,
    type WrappedNativeTokenStackRoutes,
    type YieldStackRoutes,
} from './routes';
import { type NavigateParameters } from './types';

type AccountIdentityParams = RequireAllOrNone<
    { networkSymbol: NetworkSymbol; accountType: AccountType; accountIndex: number },
    'networkSymbol' | 'accountType' | 'accountIndex'
>;

export type CloseActionType = 'back' | 'close';
export type AccountOverviewTab = 'tokens' | 'defi' | 'hidden' | 'inactive';
export type AccountOverviewFlow = 'overview' | 'send';
export type DeviceSuspicionCause =
    | 'deviceLooksDifferent'
    | 'firmwareAlreadyInstalled'
    | 'untrustedReseller'
    | 'plasticWrap'
    | 'securitySeal'
    | 'packaging';

type DeviceCompromisedModalFailedCheck =
    | 'device-id'
    | 'device-invariability'
    | 'device-authenticity'
    | 'entropy'
    | 'entropy-discovery'
    | 'firmware-authenticity';

type ReceiveAddressParams = {
    accountKey?: AccountKey;
    tokenContract?: TokenAddress;
    closeActionType: CloseActionType;
} & AccountIdentityParams;

type AssetParams = {
    networkSymbol: NetworkSymbol;
    tokenContract?: TokenAddress;
};

export type AccountsStackParamList = {
    [AccountsStackRoutes.Accounts]: { networksFilter?: NetworkSymbol[] } | undefined;
};

export type AccountDetailStackParamList = {
    [AccountDetailStackRoutes.AccountSettings]: { accountKey: AccountKey };
};

export type SignVerifyStackParamList = {
    [SignVerifyStackRoutes.DeviceConnectionGuard]: undefined;
    [SignVerifyStackRoutes.ContinueOnTrezor]: undefined;
};

export type AssetsStackParamList = {
    [AssetsStackRoutes.AssetDetail]: AssetParams;
    [AssetsStackRoutes.HiddenTokens]: undefined;
};

export type EarnStackParamList = {
    [EarnStackRoutes.Earn]: undefined;
};

export type YieldFlowParams = {
    accountKey: AccountKey;
    tokenContract: TokenAddress;
    yieldId?: string;
};

export type YieldClaimVaultParams = {
    name: string;
    tokenContract: TokenAddress;
};

export type YieldClaimParams = {
    accountKey: AccountKey;
    vault?: YieldClaimVaultParams;
};

export type WrappedNativeTokenPendingTxParams = {
    amount: string;
    fee?: string;
    nonce: number;
    submittedAt: number;
    txid: string;
};

export type StakingPendingTxParams = {
    amountInBaseUnits: string;
    fee?: string;
    productId?: string;
    submittedAt: number;
    txid: string;
};

type YieldDepositApprovalReviewParams = YieldFlowParams & {
    amount: string;
    approvalLimitType: AllowanceLimitType;
};

export type YieldDepositRevokeParams = YieldFlowParams & {
    amount?: string;
    shouldShowLowLimitWarning?: boolean;
};

export type YieldDepositRevokeReviewParams = YieldFlowParams & {
    amount: string;
    isAmountUnlimited: boolean;
};

export type YieldWithdrawParams = YieldFlowParams & {
    withdrawFlowType?: 'withdraw' | 'redeem';
};

export type YieldStackParamList = {
    [YieldStackRoutes.HowYieldWorks]: YieldFlowParams & { isInfoOnly?: boolean };
    [YieldStackRoutes.YieldConsents]: YieldFlowParams;
    [YieldStackRoutes.YieldClaim]: YieldClaimParams;
    [YieldStackRoutes.YieldClaimReview]: YieldClaimParams;
    [YieldStackRoutes.YieldClaimComplete]: YieldClaimParams;
    [YieldStackRoutes.YieldDepositWrap]: YieldFlowParams;
    [YieldStackRoutes.YieldDepositWrapReview]: YieldFlowParams;
    [YieldStackRoutes.YieldDepositApproval]: YieldFlowParams;
    [YieldStackRoutes.YieldDeposit]: YieldFlowParams;
    [YieldStackRoutes.YieldDepositNoBalance]: YieldFlowParams;
    [YieldStackRoutes.YieldDepositRevoke]: YieldDepositRevokeParams;
    [YieldStackRoutes.YieldWithdraw]: YieldWithdrawParams;
    [YieldStackRoutes.YieldDepositApprovalReview]: YieldDepositApprovalReviewParams;
    [YieldStackRoutes.YieldDepositRevokeReview]: YieldDepositRevokeReviewParams;
    [YieldStackRoutes.YieldDepositReview]: YieldFlowParams;
    [YieldStackRoutes.YieldWithdrawUnwrap]: YieldWithdrawParams;
    [YieldStackRoutes.YieldWithdrawUnwrapReview]: YieldWithdrawParams;
    [YieldStackRoutes.YieldWithdrawReview]: YieldWithdrawParams;
    [YieldStackRoutes.YieldDepositComplete]: YieldFlowParams;
    [YieldStackRoutes.YieldWithdrawComplete]: YieldWithdrawParams;
};

type WrappedNativeTokenFormParams = {
    accountKey: AccountKey;
    pendingTransaction?: WrappedNativeTokenPendingTxParams;
};

type WrappedNativeTokenReviewParams = {
    accountKey: AccountKey;
    amount: string;
    unsignedTransaction: string;
};

type WrappedNativeTokenCompleteParams = {
    accountKey: AccountKey;
    amount: string;
};

export type WrappedNativeTokenStackParamList = {
    [WrappedNativeTokenStackRoutes.WrapNativeToken]: WrappedNativeTokenFormParams;
    [WrappedNativeTokenStackRoutes.WrapNativeTokenReview]: WrappedNativeTokenReviewParams;
    [WrappedNativeTokenStackRoutes.WrapNativeTokenComplete]: WrappedNativeTokenCompleteParams;
    [WrappedNativeTokenStackRoutes.UnwrapNativeToken]: WrappedNativeTokenFormParams;
    [WrappedNativeTokenStackRoutes.UnwrapNativeTokenReview]: WrappedNativeTokenReviewParams;
    [WrappedNativeTokenStackRoutes.UnwrapNativeTokenComplete]: WrappedNativeTokenCompleteParams;
};

export type HomeStackParamList = {
    [HomeStackRoutes.Home]: undefined;
};

export type DemoAccountQuestionnaireStackParamList = {
    [DemoAccountQuestionnaireStackRoutes.Intro]: undefined;
    [DemoAccountQuestionnaireStackRoutes.Reason]: undefined;
    [DemoAccountQuestionnaireStackRoutes.SuiteAction]: undefined;
    [DemoAccountQuestionnaireStackRoutes.Success]: undefined;
};

export type SettingsStackParamList = {
    [SettingsStackRoutes.SettingsPreferences]: undefined;
    [SettingsStackRoutes.SettingsPrivacy]: undefined;
    [SettingsStackRoutes.SettingsViewOnly]: undefined;
    [SettingsStackRoutes.SettingsSupport]: undefined;
    [SettingsStackRoutes.SettingsAppLog]: undefined;
    [SettingsStackRoutes.SettingsNetworks]: undefined;
    [SettingsStackRoutes.SettingsNetworkBackends]: {
        networkSymbol: NetworkSymbol;
    };
    [SettingsStackRoutes.SettingsSuiteSync]: undefined;
    [SettingsStackRoutes.SettingsSecurity]: undefined;
    [SettingsStackRoutes.SettingsAdvanced]: undefined;
    [SettingsStackRoutes.SettingsDustPhishing]: undefined;
    [SettingsStackRoutes.SettingsExperimental]: undefined;
    [SettingsStackRoutes.TurnOffDeviceAuthenticityCheck]: undefined;
    [SettingsStackRoutes.TurnOffFirmwareAuthenticityCheck]: undefined;
    [SettingsStackRoutes.SettingsTradingLocation]: undefined;
};

export type ReceiveStackParamList = {
    [ReceiveStackRoutes.ReceiveCrossroads]: undefined;
    [ReceiveStackRoutes.ReceiveDiscovery]: { asset: TradingAssetOption };
    [ReceiveStackRoutes.ReceiveAccounts]: {
        asset: TradingAssetOption;
        closeActionType: CloseActionType;
    };
    [ReceiveStackRoutes.ReceiveAddress]: ReceiveAddressParams;
    [ReceiveStackRoutes.ReceiveAddressVerification]: {
        accountKey: AccountKey;
        addressPath: string;
        source: ReceiveAddressVerificationSource;
    };
    [ReceiveStackRoutes.ReceiveAddressList]: {
        accountKey: AccountKey;
    };
    [ReceiveStackRoutes.ReceiveAddressDetail]: {
        accountKey: AccountKey;
        addressPath: string;
    };
};

export type ReceiveAddressVerificationStackParamList = {
    [ReceiveAddressVerificationStackRoutes.DeviceConnectionGuard]: undefined;
    [ReceiveAddressVerificationStackRoutes.ContinueOnTrezor]: {
        accountKey: AccountKey;
        addressPath: string;
        source: ReceiveAddressVerificationSource;
    };
};

export type SendStackParamList = {
    [SendStackRoutes.SendAccounts]: { asset?: AssetParams } | undefined;
    [SendStackRoutes.SendOutputs]: {
        accountKey: AccountKey;
        tokenContract?: TokenAddress;
        postNavigationAction?: 'deviceDisconnectedAlert';
        initialAddress?: string;
        initialAmount?: string;
    };
    [SendStackRoutes.SendUtxo]: {
        accountKey: AccountKey;
        amount?: string;
    };
    [SendStackRoutes.SendDestinationTagReview]: {
        destinationTag: string;
        transaction: GeneralPrecomposedTransactionFinal;
        accountKey: AccountKey;
        tokenContract?: TokenAddress;
    };
    [SendStackRoutes.SendAddressReview]: {
        transaction: GeneralPrecomposedTransactionFinal;
        accountKey: AccountKey;
        tokenContract?: TokenAddress;
        prevHeaderHeight?: number;
        initialSnapIndex?: number;
    };
    [SendStackRoutes.SendOutputsReview]: {
        accountKey: AccountKey;
        tokenContract?: TokenAddress;
        prevHeaderHeight?: number;
        initialSnapIndex?: number;
    };
};

export type AppTabsParamList = {
    [AppTabsRoutes.HomeStack]: NavigatorScreenParams<HomeStackParamList>;
    [AppTabsRoutes.AccountsStack]: NavigatorScreenParams<AccountsStackParamList>;
    [AppTabsRoutes.EarnStack]: NavigatorScreenParams<EarnStackParamList>;
    [AppTabsRoutes.Trading]: TradingScreenParams | undefined;
    [AppTabsRoutes.Settings]: undefined;
};

export type OnboardingStackParamList = {
    [OnboardingStackRoutes.Welcome]: undefined;
    [OnboardingStackRoutes.AnalyticsConsent]: undefined;
    [OnboardingStackRoutes.Biometrics]: undefined;
    [OnboardingStackRoutes.TradingLocation]: undefined;
};

export type DeviceOnboardingStackParamList = {
    [DeviceOnboardingStackRoutes.DeviceDisconnected]: {
        wasDeviceConnectedViaBluetooth: boolean;
    };
    [DeviceOnboardingStackRoutes.DeviceVisualCheck]: {
        deviceModel: DeviceModelInternal;
    };
    [DeviceOnboardingStackRoutes.SuspiciousDevice]: {
        suspicionCause: DeviceSuspicionCause;
    };
    [DeviceOnboardingStackRoutes.PackagingVisualCheck]: undefined;
    [DeviceOnboardingStackRoutes.FirmwareInfo]: undefined;
    [DeviceOnboardingStackRoutes.ConfirmFirmwareUpdate]: undefined;
    [DeviceOnboardingStackRoutes.FirmwareInstallation]: undefined;
    [DeviceOnboardingStackRoutes.ThpPairingInfo]: undefined;
    [DeviceOnboardingStackRoutes.ThpConfirmation]: undefined;
    [DeviceOnboardingStackRoutes.ThpCodeEntry]: undefined;
    [DeviceOnboardingStackRoutes.ThpPairingSuccess]: undefined;
    [DeviceOnboardingStackRoutes.DeviceAuthenticity]: undefined;
    [DeviceOnboardingStackRoutes.DeviceAuthenticitySuccess]: undefined;
    [DeviceOnboardingStackRoutes.DeviceTutorial]: undefined;
    [DeviceOnboardingStackRoutes.CreateOrRecoverCrossroads]: undefined;
    [DeviceOnboardingStackRoutes.CreateWalletLoading]: undefined;
    [DeviceOnboardingStackRoutes.WalletBackupTutorial]: undefined;
    [DeviceOnboardingStackRoutes.WalletCreation]: {
        walletBackupType: BackupType;
    };
    [DeviceOnboardingStackRoutes.RecoveryInstructions]: undefined;
    [DeviceOnboardingStackRoutes.WalletRecovery]: undefined;
    [DeviceOnboardingStackRoutes.WalletCreatedSuccess]: {
        flowType: 'create' | 'recover';
    };
    [DeviceOnboardingStackRoutes.WalletBackupRecap]: undefined;
    [DeviceOnboardingStackRoutes.WalletRecoveryRecap]: undefined;
    [DeviceOnboardingStackRoutes.CreatePin]: undefined;
    [DeviceOnboardingStackRoutes.Congratulations]: undefined;
};

export type AccountsImportStackParamList = {
    [AccountsImportStackRoutes.SelectNetwork]: undefined;
    [AccountsImportStackRoutes.XpubScan]: {
        qrCode?: string;
        networkSymbol: NetworkSymbol;
    };
    [AccountsImportStackRoutes.AccountImportLoading]: {
        xpubAddress: XpubAddress;
        networkSymbol: NetworkSymbol;
    };
    [AccountsImportStackRoutes.AccountImportSummary]: {
        accountInfo: AccountInfo;
        networkSymbol: NetworkSymbol;
    };
};

export type AddCoinFlowType = 'home' | 'receive' | 'accounts' | 'trade' | 'earn';

export type AddCoinEarnFlowParams =
    | { earnType: 'staking' }
    | {
          earnType: 'yield';
          yieldId: string;
          underlyingTokenContract: TokenAddress;
          receiptTokenContract: TokenAddress | null;
      };

export type PinActionType = 'enable' | 'change' | 'disable';

export type AddCoinAccountStackParamList = {
    [AddCoinAccountStackRoutes.AddCoinAccount]: {
        flowType: AddCoinFlowType;
    };
    [AddCoinAccountStackRoutes.SelectAccountType]: {
        accountType: AccountType;
        networkSymbol: NetworkSymbol;
        flowType: AddCoinFlowType;
    };
    [AddCoinAccountStackRoutes.AddCoinDiscoveryRunning]: {
        networkSymbol: NetworkSymbol;
        flowType: AddCoinFlowType;
        earnFlowParams?: AddCoinEarnFlowParams;
    };
    [AddCoinAccountStackRoutes.AddCoinDiscoveryFinished]: {
        networkSymbol: NetworkSymbol;
        flowType: AddCoinFlowType;
        earnFlowParams?: AddCoinEarnFlowParams;
    };
};

export type DeviceSettingsStackParamList = {
    [DeviceSettingsStackRoutes.DeviceSettings]: undefined;
    [DeviceSettingsStackRoutes.DeviceNameStack]: undefined;
    [DeviceSettingsStackRoutes.DeviceFirmware]: {
        closeActionType: CloseActionType;
    };
    [DeviceSettingsStackRoutes.FirmwareUpdateStack]: undefined;
    [DeviceSettingsStackRoutes.FirmwareLanguageStack]: undefined;
    [DeviceSettingsStackRoutes.DeviceConnection]: undefined;
    [DeviceSettingsStackRoutes.DeviceAutoConnectStack]: undefined;
    [DeviceSettingsStackRoutes.ForgetDevice]: undefined;
    [DeviceSettingsStackRoutes.ForgetDeviceStack]: NavigatorScreenParams<ForgetDeviceStackParamList>;
    [DeviceSettingsStackRoutes.DevicePinProtection]: undefined;
    [DeviceSettingsStackRoutes.DevicePinProtectionStack]: {
        type: PinActionType;
    };
    [DeviceSettingsStackRoutes.DeviceBackupAndPassphrase]: undefined;
    [DeviceSettingsStackRoutes.DeviceCheckBackupStack]: undefined;
    [DeviceSettingsStackRoutes.DevicePassphraseStack]: undefined;
    [DeviceSettingsStackRoutes.DeviceAuthenticity]: undefined;
    [DeviceSettingsStackRoutes.DeviceAuthenticityStack]:
        NavigatorScreenParams<DeviceAuthenticityStackParamList> | undefined;
    [DeviceSettingsStackRoutes.WipeDevice]: undefined;
    [DeviceSettingsStackRoutes.WipeDeviceStack]:
        NavigatorScreenParams<WipeDeviceStackParamList> | undefined;
};

export type DeviceNameStackParamList = {
    [DeviceNameStackRoutes.DeviceConnectionGuard]: undefined;
    [DeviceNameStackRoutes.DeviceName]: undefined;
    [DeviceNameStackRoutes.ContinueOnTrezor]: undefined;
    [DeviceNameStackRoutes.DeviceNameLoadingScreen]: undefined;
};

export type FirmwareUpdateStackParamList = {
    [FirmwareUpdateStackRoutes.DeviceConnectionGuard]: undefined;
    [FirmwareUpdateStackRoutes.ConfirmFirmwareUpdate]: undefined;
    [FirmwareUpdateStackRoutes.FirmwareInstallation]: undefined;
    [FirmwareUpdateStackRoutes.ThpConfirmation]: undefined;
};

export type FirmwareLanguageStackParamList = {
    [FirmwareLanguageStackRoutes.DeviceConnectionGuard]: undefined;
    [FirmwareLanguageStackRoutes.ConfirmLanguageChange]: undefined;
};

export type DeviceAutoConnectStackParamList = {
    [DeviceAutoConnectStackRoutes.DeviceConnectionGuard]: undefined;
    [DeviceAutoConnectStackRoutes.ConfirmAutoConnect]: undefined;
};

export type ForgetDeviceStackParamList = {
    [ForgetDeviceStackRoutes.ForgetDeviceConfirmation]: undefined;
    [ForgetDeviceStackRoutes.ForgetDeviceGuide]: undefined;
    [ForgetDeviceStackRoutes.ForgetDeviceFinish]: undefined;
};

export type DevicePinProtectionStackParamList = {
    [DevicePinProtectionStackRoutes.DeviceConnectionGuard]: undefined;
    [DevicePinProtectionStackRoutes.ContinueOnTrezor]: undefined;
    [DevicePinProtectionStackRoutes.EnterCurrentPin]: undefined;
    [DevicePinProtectionStackRoutes.EnterNewPin]: undefined;
    [DevicePinProtectionStackRoutes.ConfirmNewPin]: undefined;
};

export type WipeDeviceStackParamList = {
    [WipeDeviceStackRoutes.DeviceConnectionGuard]: undefined;
    [WipeDeviceStackRoutes.ContinueOnTrezor]: undefined;
    [WipeDeviceStackRoutes.WipeDeviceLoadingScreen]: undefined;
    [WipeDeviceStackRoutes.FactoryReset]: undefined;
};

export type DeviceCheckBackupStackParamList = {
    [DeviceCheckBackupStackRoutes.DeviceConnectionGuard]: undefined;
    [DeviceCheckBackupStackRoutes.CheckBackupTutorial]: undefined;
    [DeviceCheckBackupStackRoutes.CheckBackup]: undefined;
    [DeviceCheckBackupStackRoutes.CheckBackupSuccess]: undefined;
    [DeviceCheckBackupStackRoutes.CheckBackupRecap]: undefined;
    [DeviceCheckBackupStackRoutes.UnsupportedModel]: {
        deviceModel: string;
    };
    [DeviceCheckBackupStackRoutes.CheckBackupSupport]: undefined;
    [DeviceCheckBackupStackRoutes.CheckBackupFail]: undefined;
};

export type DevicePassphraseStackParamList = {
    [DevicePassphraseStackRoutes.DeviceConnectionGuard]: undefined;
    [DevicePassphraseStackRoutes.ContinueOnTrezor]: undefined;
};

export type DeviceAuthenticityStackParamList = {
    [DeviceAuthenticityStackRoutes.DeviceConnectionGuard]: undefined;
    [DeviceAuthenticityStackRoutes.AuthenticityCheck]: undefined;
    [DeviceAuthenticityStackRoutes.AuthenticitySuccess]: undefined;
};

export type AuthorizeDeviceStackParamList = {
    [AuthorizeDeviceStackRoutes.DeviceConnectionGuard]:
        { onCancelNavigationTarget: NavigateParameters<RootStackParamList> } | undefined;
    [AuthorizeDeviceStackRoutes.ConnectDeviceCrossroads]: undefined;
    [AuthorizeDeviceStackRoutes.ConnectAndUnlockDevice]: undefined;
    [AuthorizeDeviceStackRoutes.TurnOnAndUnlockDevice]: undefined;
    [AuthorizeDeviceStackRoutes.ConnectBluetoothDevice]: undefined;
    [AuthorizeDeviceStackRoutes.RemoveBluetoothDevice]: undefined;
    [AuthorizeDeviceStackRoutes.PinMatrix]: undefined;
    [AuthorizeDeviceStackRoutes.ConnectingDevice]: undefined;
    [AuthorizeDeviceStackRoutes.ThpConfirmation]: undefined;
    [AuthorizeDeviceStackRoutes.ThpCodeEntry]: undefined;
    [AuthorizeDeviceStackRoutes.PassphraseConfirmOnTrezor]: undefined;
    [AuthorizeDeviceStackRoutes.PassphraseEnterOnTrezor]: undefined;
    [AuthorizeDeviceStackRoutes.PassphraseForm]: undefined;
    [AuthorizeDeviceStackRoutes.CoinEnablingInit]: undefined;
    [AuthorizeDeviceStackRoutes.ContinueOnTrezor]: undefined;
};

export type PassphraseStackParamList = {
    [PassphraseStackRoutes.PassphraseForm]: undefined;
    [PassphraseStackRoutes.PassphraseEnterOnTrezor]: undefined;
    [PassphraseStackRoutes.PassphraseConfirmOnTrezor]: undefined;
    [PassphraseStackRoutes.PassphraseLoading]: undefined;
    [PassphraseStackRoutes.PassphraseRedirecting]: undefined;
    [PassphraseStackRoutes.PassphraseDuplicateAlert]: undefined;
    [PassphraseStackRoutes.PassphraseEmptyWallet]: undefined;
    [PassphraseStackRoutes.PassphraseMismatchAlert]: undefined;
    [PassphraseStackRoutes.PassphraseVerifyEmptyWallet]: undefined;
};

export type RootStackParamList = {
    [RootStackRoutes.AppTabs]: NavigatorScreenParams<AppTabsParamList>;
    [RootStackRoutes.AccountDetailStack]: NavigatorScreenParams<AccountDetailStackParamList>;
    [RootStackRoutes.AssetsStack]: NavigatorScreenParams<AssetsStackParamList>;
    [RootStackRoutes.AccountOverview]: {
        accountKey: AccountKey;
        tab?: AccountOverviewTab;
        flowType?: AccountOverviewFlow;
    } & AccountIdentityParams;
    [RootStackRoutes.OnboardingStack]: NavigatorScreenParams<OnboardingStackParamList>;
    [RootStackRoutes.DeviceOnboardingStack]: NavigatorScreenParams<DeviceOnboardingStackParamList>;
    [RootStackRoutes.AuthorizeDeviceStack]: NavigatorScreenParams<AuthorizeDeviceStackParamList>;
    [RootStackRoutes.AccountsImport]: NavigatorScreenParams<AccountsImportStackParamList>;
    [RootStackRoutes.DemoAccountQuestionnaireStack]: NavigatorScreenParams<DemoAccountQuestionnaireStackParamList>;
    [RootStackRoutes.SignVerify]: { accountKey: AccountKey };
    [RootStackRoutes.SignVerifyStack]: undefined;
    [RootStackRoutes.TransactionDetailStack]: NavigatorScreenParams<TransactionDetailStackParamList>;
    [RootStackRoutes.DevUtils]: undefined;
    [RootStackRoutes.MessageSystemManager]: undefined;
    [RootStackRoutes.MessageSystemExperiments]: undefined;
    [RootStackRoutes.AppsEmbedding]: undefined;
    [RootStackRoutes.StakingManagement]: { accountKey: AccountKey };
    [RootStackRoutes.YieldVaultDetail]: { accountKey: AccountKey; tokenContract: TokenAddress };
    [RootStackRoutes.HowStakeWorksScreen]: {
        isInfoOnly?: boolean;
        accountKey?: AccountKey;
        symbol: NetworkSymbol;
    };
    [RootStackRoutes.YieldNavigator]: NavigatorScreenParams<YieldStackParamList>;
    [RootStackRoutes.WrappedNativeTokenNavigator]: NavigatorScreenParams<WrappedNativeTokenStackParamList>;
    [RootStackRoutes.StakingForm]: {
        accountKey: AccountKey;
        pendingTransaction?: StakingPendingTxParams;
    };
    [RootStackRoutes.EarnConsents]: {
        accountKey: AccountKey;
        amount: string;
        account: Account;
    };
    [RootStackRoutes.StakingTransactionDataReview]: {
        accountKey: AccountKey;
        stakeType: 'stake' | 'unstake' | 'claim';
        amount?: string;
    };
    [RootStackRoutes.StakingTransactionComplete]: {
        accountKey: AccountKey;
        productId?: string;
        stakeType: 'stake' | 'unstake' | 'claim';
        amountInBaseUnits: string;
    };
    [RootStackRoutes.UnstakeFlow]: {
        accountKey: AccountKey;
        pendingTransaction?: StakingPendingTxParams;
    };
    [RootStackRoutes.TradingStack]: NavigatorScreenParams<TradingStackParamList>;
    [RootStackRoutes.StakingClaimReview]: {
        accountKey: AccountKey;
        symbol: NetworkSymbol;
        pendingTransaction?: StakingPendingTxParams;
    };
    [RootStackRoutes.DeviceSettingsStack]: NavigatorScreenParams<DeviceSettingsStackParamList>;
    [RootStackRoutes.AddCoinAccountStack]: NavigatorScreenParams<AddCoinAccountStackParamList>;
    [RootStackRoutes.ReceiveStack]: NavigatorScreenParams<ReceiveStackParamList>;
    [RootStackRoutes.SendStack]: NavigatorScreenParams<SendStackParamList>;
    [RootStackRoutes.ConnectPopup]: undefined;
    [RootStackRoutes.ConnectPermissions]: undefined;
    [RootStackRoutes.WalletConnectSessionPopup]: undefined;
    [RootStackRoutes.WalletConnectSwitchAccount]: {
        sessionTopic: string;
    };
    [RootStackRoutes.WalletConnectPair]: undefined;
    [RootStackRoutes.SettingsScreenStack]: NavigatorScreenParams<SettingsStackParamList>;
    [RootStackRoutes.BackupFailedModal]: undefined;
    [RootStackRoutes.DeviceCompromisedModal]: {
        failedCheck: DeviceCompromisedModalFailedCheck;
    };
    [RootStackRoutes.BootloaderMode]: undefined;
    [RootStackRoutes.TradingLocationModal]: undefined;
    [RootStackRoutes.Storybook]: undefined;
    [RootStackRoutes.PassphraseStack]: NavigatorScreenParams<PassphraseStackParamList>;
    [RootStackRoutes.StellarManageTokenStack]: NavigatorScreenParams<StellarManageTokenStackParamList>;
    [RootStackRoutes.FeatureFeedbackModal]: { feature: ExperimentalFeature };
    [RootStackRoutes.ActivityCenterStack]: NavigatorScreenParams<ActivityCenterStackParamList>;
    [RootStackRoutes.ReferAFriendStack]: NavigatorScreenParams<ReferAFriendStackParamList>;
};

export type ActivityCenterStackParamList = {
    [ActivityCenterStackRoutes.ActivityCenter]: undefined;
};

export type TransactionDetailStackParamList = {
    [TransactionDetailStackRoutes.TransactionDetail]: {
        txid: string;
        accountKey: AccountKey;
        closeActionType?: CloseActionType;
        tokenContract?: TokenAddress;
        source?: 'send';
    };
    [TransactionDetailStackRoutes.TransactionDetailOverview]: {
        txid: string;
        accountKey: AccountKey;
    };
};

export type ConfirmingScreenFlowType = AllowanceTransactionType | 'revoke-and-approve';
export type ExchangeFlowType = 'swap' | 'sign-data' | ConfirmingScreenFlowType;

export type TradingScreenParams = {
    tradingType?: TradingType;
    selectedMyAssetAccountKey?: AccountKey;
    selectedMyAssetCryptoId?: string;
    selectedTradeableAssetCryptoId?: string;
};

export type TradingStackParamList = {
    [TradingStackRoutes.TradingExchangePreview]: {
        isApproved?: boolean;
    };
    [TradingStackRoutes.TradingExchangeApproval]: {
        shouldIncreaseLimit?: boolean;
        // The approval follows a finished revoke step of a revoke-and-approve flow.
        isAfterRevoke?: boolean;
    };
    [TradingStackRoutes.TradingExchangeRevoke]: {
        shouldIncreaseLimit?: boolean;
    };
    [TradingStackRoutes.TradingSellPreview]: undefined;
    [TradingStackRoutes.TradingSellCompletion]: undefined;
    [TradingStackRoutes.TradingSellTransactionReview]: {
        accountKey: AccountKey;
        tokenContract?: TokenAddress;
        orderId: string;
    };
    [TradingStackRoutes.TradingExchangeTransactionReview]: {
        accountKey: AccountKey;
        tokenContract?: TokenAddress;
        orderId: string;
        flowType: ExchangeFlowType;
    };
    [TradingStackRoutes.TradingConfirming]: {
        flowType: ConfirmingScreenFlowType;
    };
    [TradingStackRoutes.TradingMyAsset]: {
        tradingType: Extract<TradingType, 'sell' | 'exchange'>;
    };
    [TradingStackRoutes.TradingTradeableAsset]: {
        tradingType: Extract<TradingType, 'buy' | 'exchange'>;
    };
    [TradingStackRoutes.ReceiveAccounts]: {
        symbol: NetworkSymbol;
        tradingType: Exclude<TradingType, 'sell'>;
    };
    [TradingStackRoutes.TradingReceiveAddress]: {
        accountKey: AccountKey;
        tradingType: Exclude<TradingType, 'sell'>;
    };
    [TradingStackRoutes.TradingHistory]: undefined;
    [TradingStackRoutes.TradingHistoryDetail]: { orderId: string };
    [TradingStackRoutes.TradingBuyPreview]: undefined;
};

export type StellarManageTokenStackParamList = {
    [StellarManageTokenStackRoutes.ManualTokenInput]: {
        accountKey: AccountKey;
    };
    [StellarManageTokenStackRoutes.ActivationFee]: {
        accountKey: AccountKey;
        tokenContract: TokenAddress;
        isTrading?: boolean;
    };
    [StellarManageTokenStackRoutes.DeactivationFee]: {
        accountKey: AccountKey;
        tokenContract: TokenAddress;
    };
};

export type ReferAFriendStackParamList = {
    [ReferAFriendStackRoutes.ReferAFriend]: undefined;
    [ReferAFriendStackRoutes.JoinReferAFriendStack]: undefined;
};

export type JoinReferAFriendStackParamList = {
    [JoinReferAFriendStackRoutes.DeviceConnectionGuard]: undefined;
    [JoinReferAFriendStackRoutes.ContinueOnTrezor]: undefined;
};
