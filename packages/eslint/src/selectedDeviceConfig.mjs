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
        'suite-native-app/app/src/hooks/useReportAppInitToAnalytics.ts',
        'suite-native-app/module-home/src/screens/HomeScreen/components/AutoEjectAnimation.tsx',
        'suite-native/device-manager/src/components/DeviceManager.tsx',
        'suite-native/device/src/hooks/useInitiallySelectedDeviceKey.ts',
        'packages/suite/src/components/earn/dashboard/EarnDashboard.tsx',
        'packages/suite/src/components/guide/GuideRouter.tsx',
        'packages/suite/src/views/home/HomeAssetDashboard.tsx',
        'packages/suite/src/views/onboarding/steps/FinalStep.tsx',
    ]),
];

/**
 * Components and hooks that still choose the device themselves.
 * Remove a file once it takes `deviceKey` from its caller; do not add new ones.
 */
const selectedDevicePendingFiles = matchFromRootAndWorkspace([
    'packages/suite/src/components/earn/utils/useRouteParamsAccount.ts',
    'packages/suite/src/components/wallet/assets/AssetApyBadge.tsx',
    'packages/suite/src/hooks/suite/useFirmwareUpgradeModal.ts',
    'packages/suite/src/views/dashboard/OnboardingFeedbackBanner/OnboardingFeedbackBanner.tsx',
    'packages/suite/src/views/onboarding/steps/FirmwareStep/FirmwareInitialStep.tsx',
    'suite-native-app/module-home/src/screens/HomeScreen/components/PortfolioAssets/PortfolioAssetsHiddenTokensOption.tsx',
    'suite-native-app/module-home/src/screens/HomeScreen/components/PortfolioAssets/PortfolioAssetsShowMore.tsx',
    'suite-native-app/module-settings/src/components/ConnectionSettings.tsx',
    'suite-native-app/module-trading/src/components/buy/BuyTradeableAssetPicker.tsx',
    'suite-native-app/module-trading/src/components/general/AccountList/AccountList.tsx',
    'suite-native/device-manager/src/components/WalletList.tsx',
    'suite-native/device/src/components/ContinueOnTrezorScreenContent.tsx',
    'suite-native/device/src/hooks/useDetectDeviceError.tsx',
    'suite-native/earn/src/hooks/useAssetYieldRate.ts',
    'suite-native/suite-sync/src/useSuiteSyncErrorHandler.ts',
    'suite-native/suite-sync/src/useTurnOnSuiteSyncGuard.tsx',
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
