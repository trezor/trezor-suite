/**
 * @typedef {import('eslint').Linter.Config} Config
 */

const selectedDeviceMessage =
    'A component or hook takes `deviceKey` from its caller. Only a root (screen, navigator, modal, layout or route view) chooses the device.';

export const selectedDeviceRestrictedImports = [
    {
        name: '@suite-common/device',
        importNames: ['selectSelectedDeviceKey'],
        message: selectedDeviceMessage,
    },
    {
        name: '@suite-native/device',
        importNames: ['useInitiallySelectedDeviceKey'],
        message: selectedDeviceMessage,
    },
];

/**
 * A workspace with its own ESLint config resolves globs from its own folder, the others from the
 * repository root, so a file is matched by both of its paths.
 *
 * @param {string[]} filePaths
 */
const matchFromRootAndWorkspace = filePaths =>
    filePaths.flatMap(filePath => [filePath, filePath.slice(filePath.indexOf('/src/') + 1)]);

/**
 * Roots: they choose the device for the components and hooks below them. The content of an alert
 * counts as one, since the alert host renders it outside the tree of its caller.
 */
const selectedDeviceRootFiles = [
    '**/*Screen.tsx',
    '**/*Navigator.tsx',
    '**/*Modal.tsx',
    '**/*Page.tsx',
    ...matchFromRootAndWorkspace([
        'packages/suite/src/components/earn/dashboard/EarnDashboard.tsx',
        'packages/suite/src/components/guide/GuideRouter.tsx',
        'packages/suite/src/components/suite/ConnectAppBar.tsx',
        'packages/suite/src/components/suite/banners/SuiteBanners/SuiteBanners.tsx',
        'packages/suite/src/components/suite/layouts/SuiteLayout/AddPassphraseWalletFlow.tsx',
        'packages/suite/src/components/suite/layouts/SuiteLayout/CoinjoinBars/CoinjoinStatusBar.tsx',
        'packages/suite/src/components/suite/layouts/SuiteLayout/DeviceSelector/DeviceSelector.tsx',
        'packages/suite/src/components/suite/layouts/SuiteLayout/PageHeader/PageHeader.tsx',
        'packages/suite/src/components/suite/modals/ReduxModal/UserContextModal/ConnectAddressConfirmation.tsx',
        'packages/suite/src/components/suite/modals/ReduxModal/UserContextModal/ConnectSelectAccount/ConnectSelectAccount.tsx',
        'packages/suite/src/components/suite/notifications/NotificationRenderer/CoinProtocolRenderer.tsx',
        'packages/suite/src/components/suite/notifications/NotificationRenderer/TransactionRenderer.tsx',
        'packages/suite/src/components/wallet/WalletLayout/WalletLayout.tsx',
        'packages/suite/src/support/suite/ConnectPopupModals.tsx',
        'packages/suite/src/support/suite/useConnectPopupDesktop.tsx',
        'packages/suite/src/views/backup/Backup.tsx',
        'packages/suite/src/views/firmware/FirmwareCustom.tsx',
        'packages/suite/src/views/firmware/FirmwareUpdate.tsx',
        'packages/suite/src/views/home/HomeAssetDashboard.tsx',
        'packages/suite/src/views/onboarding/steps/BackupTypeStep.tsx',
        'packages/suite/src/views/onboarding/steps/CreateWalletAndBackupStep.tsx',
        'packages/suite/src/views/onboarding/steps/DeviceAuthenticityStep.tsx',
        'packages/suite/src/views/onboarding/steps/DeviceTutorialStep.tsx',
        'packages/suite/src/views/onboarding/steps/FinalStep.tsx',
        'packages/suite/src/views/onboarding/steps/FirmwareStep/FirmwareStep.tsx',
        'packages/suite/src/views/onboarding/steps/PinStep.tsx',
        'packages/suite/src/views/onboarding/steps/RecoveryStep/RecoveryStep.tsx',
        'packages/suite/src/views/onboarding/steps/SecurityCheckStep.tsx',
        'packages/suite/src/views/recovery/Recovery.tsx',
        'packages/suite/src/views/suite/SwitchDevice/SwitchDevice.tsx',
        'packages/suite/src/views/wallet/trading/common/TradingLayout/useTradingPageHeader.tsx',
        'suite-app/app/src/Preloader/Preloader.tsx',
        'suite-app/app/src/layouts/Sidebar/OnboardingSidebar.tsx',
        'suite-app/app/src/layouts/Sidebar/Sidebar.tsx',
        'suite-app/module-onboarding/src/Onboarding.tsx',
        'suite-native-app/app/src/BannersRenderer.tsx',
        'suite-native-app/app/src/hooks/useGlobalHooks.tsx',
        'suite-native-app/app/src/hooks/useReportAppInitToAnalytics.ts',
        'suite-native-app/module-home/src/screens/HomeScreen/components/AutoEjectAnimation.tsx',
        'suite-native/device-manager/src/components/DeviceManager.tsx',
        'suite-native/device/src/components/DeviceInteractionScreenWrapper.tsx',
        'suite-native/device/src/hooks/useInitiallySelectedDeviceKey.ts',
        'suite-native/passphrase/src/components/PassphraseFlowDoneRedirect.tsx',
    ]),
];

/**
 * Components and hooks that still choose the device themselves.
 * Remove a file once it takes `deviceKey` from its caller; do not add new ones.
 */
const selectedDevicePendingFiles = matchFromRootAndWorkspace([
    'packages/suite/src/components/earn/common/position/EarnPositionAccountBanners.tsx',
    'packages/suite/src/components/earn/utils/useRouteParamsAccount.ts',
    'packages/suite/src/components/suite/SecurityCheck/components/SecurityCheckLayout.tsx',
    'packages/suite/src/components/wallet/assets/AssetApyBadge.tsx',
    'packages/suite/src/hooks/suite/useDiscovery.ts',
    'packages/suite/src/hooks/suite/useFirmwareUpgradeModal.ts',
    'packages/suite/src/hooks/wallet/trading/form/common/useTradingAssetPickerModal.ts',
    'packages/suite/src/hooks/wallet/trading/form/common/useTradingComposeTransaction.ts',
    'packages/suite/src/hooks/wallet/trading/form/common/useTradingFindAccountOrToken.ts',
    'packages/suite/src/hooks/wallet/trading/form/useTradingReceiveAddress.ts',
    'packages/suite/src/hooks/wallet/trading/useTradingExchangeTradeActions.ts',
    'packages/suite/src/views/dashboard/OnboardingFeedbackBanner/OnboardingFeedbackBanner.tsx',
    'packages/suite/src/views/earn/EarnLayoutFallback.tsx',
    'packages/suite/src/views/wallet/tokens/common/TokensTable/TokenRow.tsx',
    'packages/suite/src/views/wallet/trading/common/TradingDetail/TradingDetailFeedback.tsx',
    'packages/suite/src/views/wallet/trading/common/TradingForm/TradingBuyFormInputs.tsx',
    'suite-common/firmware/src/hooks/useFirmwareInstallation.ts',
    'suite-native-app/module-home/src/screens/HomeScreen/components/PortfolioAssets/PortfolioAssetsHiddenTokensOption.tsx',
    'suite-native-app/module-home/src/screens/HomeScreen/components/PortfolioAssets/PortfolioAssetsShowMore.tsx',
    'suite-native-app/module-settings/src/components/ConnectionSettings.tsx',
    'suite-native-app/module-trading/src/components/buy/BuyTradeableAssetPicker.tsx',
    'suite-native-app/module-trading/src/components/exchange/send/ExchangeSendAssetPicker.tsx',
    'suite-native-app/module-trading/src/components/general/AccountList/AccountList.tsx',
    'suite-native-app/module-trading/src/components/general/ReceiveAccount/ReceiveAccountPicker.tsx',
    'suite-native-app/module-trading/src/components/sell/send/SellSendAssetPicker.tsx',
    'suite-native-app/module-trading/src/hooks/general/form/useReceiveAccountPreselectionEffect.ts',
    'suite-native-app/module-trading/src/hooks/general/useTradingMyAssets.ts',
    'suite-native-app/module-transactions/src/components/TransactionAddress.tsx',
    'suite-native/accounts/src/components/AccountLabel.tsx',
    'suite-native/device/src/components/ContinueOnTrezorScreenContent.tsx',
    'suite-native/earn/src/hooks/useAssetYieldRate.ts',
    'suite-native/module-earn/src/hooks/earn/useEarnDeviceStatus.ts',
    'suite-native/sign-verify/src/SignVerifyForm.tsx',
    'suite-native/suite-sync/src/useSuiteSyncErrorHandler.ts',
    'suite-native/suite-sync/src/useTurnOnSuiteSyncGuard.tsx',
    'suite/account/src/labels/AccountLabeling.tsx',
    'suite/device/src/useDeviceReadyGuard.ts',
    'suite/labeling/src/Labeling.tsx',
    'suite/trading/src/views/buy/hooks/useBuyFormIsCatalogLoading.ts',
]);

/**
 * Keeps the choice of the device in the roots. The rule replaces `no-restricted-imports` for the
 * matched files, so pass the options that apply to them otherwise.
 *
 * @param {{ paths?: object[], patterns?: object[] }} [restrictedImportsOptions]
 * @returns {Config}
 */
export const createSelectedDeviceReadersConfig = (restrictedImportsOptions = {}) => ({
    files: ['**/*.tsx', '**/use[A-Z]*.ts'],
    ignores: [
        '**/*.test.*',
        '**/*.stories.*',
        ...selectedDeviceRootFiles,
        ...selectedDevicePendingFiles,
    ],
    rules: {
        'no-restricted-imports': [
            'error',
            {
                ...restrictedImportsOptions,
                paths: [
                    ...(restrictedImportsOptions.paths ?? []),
                    ...selectedDeviceRestrictedImports,
                ],
            },
        ],
    },
});
