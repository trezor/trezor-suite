// Few rules:
// 1. Never use dynamic keys IDs for example: translate(`module.graph.coin.${symbol}`) instead map it to static key: { btc: translate('module.graph.coin.btc') }
// 2. Don't split string because of formatting or nested components use Rich Text Formatting instead https://formatjs.io/docs/react-intl/components#rich-text-formatting
// 3. Always wrap keys per module/screen/feature for example: module.graph.legend

export const messages = {
    generic: {
        trezorSuite: 'Trezor Suite',
        buttons: {
            cancel: 'Cancel',
            close: 'Close',
            confirm: 'Confirm',
            continue: 'Continue',
            done: 'Done',
            dismiss: 'Dismiss',
            eject: 'Eject',
            enable: 'Enable',
            gotIt: 'Got it',
            next: 'Next',
            retry: 'Retry',
            tryAgain: 'Try again',
            edit: 'Edit',
            yes: 'Yes',
            learnMore: 'Learn more',
            copy: 'Copy',
            understand: 'I understand',
            goBack: 'Go back',
        },
        validateForm: 'Validate form',
        savedToClipboard: 'Saved to clipboard',
        unknown: 'Unknown',
        unknownError: 'Something went wrong',
        default: 'Default',
        orSeparator: 'or',
        banners: {
            offline: {
                title: "You're offline.",
                fwRevisionCheckOfflineError:
                    "Firmware authenticity check couldn't be performed.\nConnect to the internet to verify your firmware version.",
            },
            deviceDanger: {
                compromised: {
                    title: 'Unofficial firmware detected',
                    subtitle:
                        'Your Trezor may be counterfeit. To ensure your safety, receiving funds has been disabled. Contact Trezor Support immediately.',
                    cta: 'Contact Trezor Support',
                },
                revisionNotChecked: {
                    title: "Couldn't perform firmware authenticity check.",
                },
                backupFailed: {
                    title: 'Wallet backup failed',
                    subtitle: 'Wipe your Trezor, then create a wallet backup.',
                    cta: 'Wipe device & create backup',
                },
                backupNeeded: {
                    title: 'You need a wallet backup',
                    subtitle:
                        "A wallet backup is essential for recovering your assets. Don't send or receive funds with this device until you've created a backup.",
                    cta: 'Create wallet backup',
                },
            },
            outOfSuiteSyncQuota: {
                title: 'Suite Sync storage is full',
                subtitle:
                    'New labels will be saved locally on this phone, but not synced to your other devices.',
                cta: 'Contact Trezor Support',
                dismiss: 'Dismiss',
            },
        },
        tokens: '+ Tokens',
        unknownToken: 'Unknown token',
        warning: 'Warning',
    },
    icons: {
        networkIconHint: 'Network Icon',
        tokenIconHint: 'Token Icon',
        cryptoIconHint: 'Crypto Icon',
    },
    stepCards: {
        stepper: 'Step {stepNumber} of {stepCount}',
    },
    messageSystem: {
        killswitch: {
            title: 'Update required',
            content: 'Update to continue using Trezor Suite. Your funds are secure.',
        },
    },
    forms: {
        errors: {
            mixed: {
                required: 'Field is mandatory',
            },
            string: {
                max: 'Character limit exceeded',
            },
        },
    },
    suiteSync: {
        label: 'Label',
        addLabel: 'Add label',
        enabledToast: 'Suite Sync turned on.',
        disableAlert: {
            title: 'Turn off Suite Sync?',
            description:
                "Turning off Suite Sync disables labeling. Your labels will stay safely encrypted, but they won't be visible until you turn Suite Sync back on.",
            cta: 'Turn off',
        },
        enableAlert: {
            title: 'Turn on Suite Sync to use labels',
            description:
                'Suite Sync keeps your data up to date on all your devices. Your data stays local and syncs only with devices you approve.',
            cta: 'Turn on',
        },
        firmwareUpdateAlert: {
            title: 'Firmware update required',
            description: 'Update firmware on the device to use Suite Sync.',
            primaryButtonTitle: 'Update',
            secondaryButtonTitle: 'Not now',
        },
        errors: {
            deviceCancelled: 'Activation was canceled on the device.',
            deviceError: 'Device communication failed.',
            suiteSyncUpdateError: 'Failed to update data.',
            suiteSyncUnavailable: 'Suite Sync unavailable on this device.',
            quotaManagerCommunicationFailed: 'Quota Manager communication failed.',
            lazyLoadingError:
                'Something went wrong. Try restarting the app. If the problem continues, contact Trezor Support.',
        },
    },
    moduleHome: {
        totalBalance: 'Total balance',
        assets: {
            title: 'Assets',
            showMore: 'Show more',
            showLess: 'Show less',
            loadingBalances: 'Loading balances',
            viewOptionsSheet: {
                title: 'View options',
                groupBy: 'Group by',
                groupingDefault: 'Default',
                groupingNetworks: 'By networks',
                tokens: 'Tokens',
                showSmallBalances: 'Show small balances',
                smallBalancesSummary: '{count, plural, one {# asset} other {# assets}}',
                hiddenTokens: 'Hidden tokens',
            },
            newBanner: {
                title: 'New! A simpler view of your assets',
                description:
                    'Each asset is totaled across every account that holds it. Click on it to see more details.',
            },
            feedback: {
                title: 'What do you think of the new asset table?',
            },
            emptyState: {
                title: "You don't hold any assets",
                subtitle:
                    'Your balance is zero. Receive crypto from another wallet or buy more to add funds.',
            },
            smallBalancesEmptyState: {
                title: 'You only hold small balances right now.',
            },
        },
        graphIgnoredNetworks:
            "{networksString} and all related tokens are included in your portfolio balance, but aren't currently supported in the graph.",
        emptyState: {
            uninitializedDevice: {
                title: 'Your Trezor is ready to set up',
                subtitle: 'You can do this anytime.',
                button: 'Set up my Trezor',
            },
            deviceChecksRequired: {
                title: 'Check your Trezor',
                subtitle: 'Confirm your Trezor is genuine before using it.',
                button: 'Check my Trezor',
            },
            firmwareUpdateRequired: {
                title: 'Firmware update required',
                subtitle: 'Update the firmware to continue using your Trezor with this app.',
                button: 'Update firmware',
            },
            initializedDevice: {
                title: 'Your wallet is ready',
                subtitle: 'Add the networks you want to use.',
                button: 'Get started',
            },
            discoveryNotFinished: {
                title: 'Reconnect your Trezor',
                subtitle:
                    'Your Trezor was disconnected before any assets could be discovered. Reconnect it to finish setup.',
            },
            portfolioTracker: {
                title: 'Get started',
                subtitle: 'Sync your asset addresses and view your portfolio balance.',
                primaryButton: 'Sync & Track',
                alert: 'This requires access to Trezor Suite asset addresses.',
            },
            connectTrezor: {
                title: {
                    ios: 'Connect your Trezor Safe 7',
                    android: 'Connect your Trezor',
                },
                description: 'Manage your assets with your Trezor connected.',
                connectButton: 'Connect',
            },
            syncCoins: {
                title: 'Track your assets ',
                description: 'Sync your favorite assets and track balances with portfolio tracker.',
                syncButton: 'Sync & Track',
            },
            demoAccountQuestionnaire: {
                title: "Don't have a Trezor yet?",
                description: 'Help us shape a better experience for you.',
                button: "I don't have a Trezor",
            },
            getTrezorCta: {
                title: "Don't have a Trezor yet?",
                button: 'Get Trezor',
            },
            onboardingFeedbackBanner: {
                title: 'Help us improve',
                subtitle: 'Tell us about your Trezor setup experience.',
                button: 'Take the survey',
            },
        },
        buttons: {
            receive: 'Receive',
            send: 'Send',
            buy: 'Buy',
            referral: 'Earn $20 per referral',
        },
        firmwareUpdateAlert: {
            title: 'New firmware is available',
            version: 'Version {version}',
            button: {
                close: 'Close',
                update: 'Update',
            },
        },
        suiteSyncAlert: {
            title: 'Allow Suite Sync',
            description:
                'Allow Suite Sync to view and edit your labels, wallet names, and account names.',
            button: 'Allow',
            connectDescription:
                'Connect your Trezor and allow Suite Sync to view and edit your labels, wallet names, and account names.',
            connectButton: 'Connect & allow',
        },
        suiteSyncFirmwareUpdateAlert: {
            title: 'Firmware update required',
            description: 'Update firmware on your Trezor to use Suite Sync.',
            button: 'Update',
        },
    },
    accounts: {
        accountLabelFieldHint: {
            letterCount: '{current} / {max} characters',
        },
        searchForm: {
            searchAccountsPlaceholder: 'Search accounts',
            placeholder: 'Search assets',
        },
    },
    accountList: {
        numberOfTokens: '+{numberOfTokens, plural, one{1 token} other{# tokens}}',
        staking: 'Staking',
        stakingDisabled: 'Staking is currently unavailable.',
        rewardsReduced: 'No rewards',
        externalPool: 'External pool',
    },
    assets: {
        priceChangePeriod: '7d',
        dashboard: {
            discoveryProgress: {
                loading: 'Loading...',
                stillWorking: 'Loading balances...',
            },
        },
        rediscoveryNeeded: 'Reconnect your Trezor to load all assets.',
    },
    biometrics: {
        biometricsButton: 'Unlock with biometrics',
        biometricsUnavailableAlert: {
            title: 'Biometric authentication',
            description:
                "Biometric authentication isn't set up on your phone. Configure it in your phone settings and try again.",
        },
    },
    bluetooth: {
        alerts: {
            permissionDenied: {
                title: 'Bluetooth permission needed',
                description:
                    'Trezor Suite needs permission to find and connect to nearby Trezor devices via Bluetooth.',
                primaryButton: 'Request permission',
            },
            permissionBlocked: {
                title: 'Bluetooth permission blocked',
                description:
                    'Trezor Suite needs permission to find and connect to nearby Trezor devices via Bluetooth.',
                primaryButton: 'Open system settings',
            },
            adapterDisabled: {
                title: 'Turn on Bluetooth',
                description: {
                    android:
                        'Bluetooth is currently turned off on this phone. Go to phone settings and turn on Bluetooth.',
                    ios: 'Bluetooth is currently turned off on this phone. Go to Control Center and turn it on.',
                },
                primaryButton: 'Open system settings',
            },
            locationServicesDisabled: {
                title: 'Enable Location Services',
                description:
                    'Location Services are currently disabled on this phone. Go to phone settings and enable them.',
                primaryButton: 'Open system settings',
            },
            pairingFailed: {
                title: 'Bluetooth pairing failed',
                description:
                    "The Trezor you're trying to connect may still be remembered in your phone's Bluetooth settings. Remove it and try again.",
                primaryButton: 'Open system settings',
                secondaryButton: 'Device removed',
            },
            systemUnpairing: {
                title: 'Remove from Bluetooth settings',
                description:
                    'Go to Bluetooth settings and remove your Trezor. If not, you might have trouble pairing it again in the future.',
                primaryButton: 'Open system settings',
                secondaryButton: 'Device removed',
            },
            unpairingInstructions: {
                step1: 'Go to Settings > Bluetooth',
                step2: 'Find Trezor and tap on ⓘ',
                step3: 'Tap “Forget this device”',
            },
        },
        toasts: {
            pairingCanceled: 'Bluetooth pairing canceled',
        },
        deviceList: {
            connect: {
                title: 'Connect your Trezor',
                subtitle: 'Select the Trezor to connect.',
            },
            remove: {
                title: 'Pair your Trezor again',
                subtitle:
                    "If your Trezor isn't visible in your phone’s Bluetooth settings, try pairing it again.",
            },
        },
        deviceCard: {
            connect: {
                actionButton: 'Connect',
                pairingHint: 'Make sure the pairing code on your Trezor matches.',
            },
            remove: {
                actionButton: 'Pair again',
            },
            unknownColor: 'Unknown',
        },
    },
    moduleAccountImport: {
        title: 'Sync my assets',
        error: {
            unsupportedNetworkType: 'Unsupported account network type.',
        },
        summaryScreen: {
            title: {
                confirmToAdd: 'Confirm to add asset',
                alreadySynced: 'Asset already synced',
            },
            subtitle: "Here's what you have in your account.",
            tokens: 'Tokens:',
            syncAnotherCoinButton: 'Sync another asset',
        },
        coinList: {
            mainnets: 'Select a network to sync',
            testnets: 'Testnet networks (no value–for testing purposes only)',
        },
        xpubScanScreen: {
            alert: {
                address: {
                    title: 'This is your receive address',
                    description: 'To check the balance of your asset, scan your public key (XPUB).',
                    hintButton: 'Where to find it?',
                },
                xpub: {
                    title: 'Incompatible XPUB detected',
                    description: "The XPUB provided doesn't correspond with the selected network.",
                },
            },
            input: {
                label: {
                    xpub: 'Enter public key (XPUB) manually',
                    address: 'Enter address manually',
                },
            },
            scanButton: {
                xpub: 'Scan public key (XPUB)',
                address: 'Scan receive address',
            },
            hintBottomSheet: {
                title: {
                    xpub: 'Where is my public key (XPUB)?',
                    address: 'Where is my receive address?',
                },
                text: {
                    xpub: ' To view the public key (XPUB) of your account, open Trezor Suite, plug in your Trezor, then select <emphasized>Details</emphasized>, then <emphasized>Show public key</emphasized>.',
                    address:
                        'To view the receive address of your account, open the Trezor Suite desktop app, plug in your Trezor, select <emphasized>Accounts</emphasized>, then <emphasized>Receive</emphasized>, and click on <emphasized>Show full address</emphasized>.',
                },
            },
        },
        accountImportLoaderScreen: {
            loaderState: {
                balances: 'Loading balances...',
                assets: 'Confirming assets',
                transactions: 'Checking transactions...',
            },
        },
    },
    moduleAddAccounts: {
        addCoinAccountScreen: {
            title: 'Add new',
        },
        alerts: {
            tooManyAccounts: {
                title: 'You have reached the maximum number of accounts',
                description: 'You can create up to 10 accounts for each network.',
                actionPrimary: 'Close',
            },
            anotherEmptyAccount: {
                title: "Can't create another fresh account",
                description:
                    'The last account you created for this network has no transactions yet.',
                actionPrimary: 'Close',
                actionSecondary: 'Learn more',
            },
            generalError: {
                title: "We couldn't add your account.",
                description: "There's been an unknown technical issue on our end.",
                actionPrimary: 'Close',
            },
        },
        accountTypeDecisionBottomSheet: {
            title: 'Add <coin></coin> account',
            description:
                '<type></type> is the default address type. <moreLink>Learn more</moreLink>',
            buttons: {
                select: 'Change address type',
                confirm: 'Continue with <type></type>',
            },
        },
        coinDiscoveryRunningScreen: {
            title: 'Checking {coin} for balances & transactions...',
            subtitle: 'This should take just a moment.',
        },
        coinDiscoveryFinishedScreen: {
            title: {
                singular: "We've found {count} {coin} account",
                plural: "We've found {count} {coin} accounts",
            },
            orSeparator: 'OR',
            addButton: 'Add new network',
        },
        selectAccountTypeScreen: {
            title: 'Select <symbol></symbol> account type',
            accountTypes: {
                normal: {
                    title: 'SegWit',
                    subtitle: 'BIP84, P2WPKH, Bech32',
                    desc: '<li>Reduces transaction size, boosts capacity, and enhances scalability</li><li>Enables lower transaction fees</li><li>May not work with some older services.</li>',
                },
                taproot: {
                    title: 'Taproot',
                    subtitle: 'BIP86, P2TR, Bech32m',
                    desc: '<li>Enhances privacy and network efficiency</li><li>Allows more complex spending conditions privately on the blockchain</li><li>May not be supported by all services</li>',
                },
                segwit: {
                    title: 'Legacy SegWit',
                    subtitle: 'BIP49, P2SH-P2WPKH, Base58',
                    desc: '<li>Enhances privacy and network efficiency</li><li>Allows more complex spending conditions privately on the blockchain</li><li>May not be supported by all services</li>',
                },
                legacy: {
                    title: 'Legacy',
                    subtitle: 'BIP44, P2PKH, Base58',
                    desc: '<li>Uses simpler transaction formats</li><li>May result in higher transaction fees</li><li>Lacks the efficiency and features found in newer address types</li>',
                },
            },
            aboutTypesLabel: 'Curious about different address types?',
            buttons: {
                more: 'Learn more',
                confirm: 'Continue with <type></type>',
            },
        },
    },
    thp: {
        pairingInfo: {
            title: 'Create secure connection',
            subtitle: 'Trezor Suite will create a secure connection to your Trezor',
            help: {
                title: 'What is a secure connection?',
                description:
                    'A secure connection is a protected link that ensures safe communication between Trezor Suite and your device, using a one-time security code to prevent unauthorized access.',
            },
        },
        codeEntry: {
            title: 'Enter one-time security code',
            subtitle: 'Check your Trezor for the code.',
            invalidCode: {
                title: 'Incorrect security code',
                description: 'Try again with a new code.',
                getNewCodeButton: 'Get a new code',
            },
        },
        autoconnect: {
            title: 'Connect to your Trezor faster with auto-connect',
            description:
                'Use this phone regularly with your Trezor? Let Trezor Suite connect automatically—no need to approve it each time.',
            turnOnButton: 'Turn on auto-connect',
            noThanksButton: 'Not now',
        },
        pairingSuccess: {
            title: 'Secure connection created',
        },
    },
    moduleCheckBackup: {
        checkBackupTutorialScreen: {
            step1: {
                callout: "Let's check your wallet backup",
                title: 'This check verifies your wallet backup',
                description:
                    'A wallet backup is the only way to regain access to your assets if your Trezor is lost, stolen, or damaged.',
            },
            step2: {
                callout: 'To get started',
                title: 'Get your wallet backup',
                description:
                    'Your wallet backup is the list of words you wrote down when you first set up your Trezor.',
                checkButton: 'Check wallet backup',
                noBackupButton: "I don't have my wallet backup",
            },
        },
        checkBackupScreen: {
            title: 'Enter your wallet backup on your Trezor',
        },
        checkBackupSuccessScreen: {
            title: 'Your backup is valid',
        },
        checkBackupRecapScreen: {
            callout: 'Store your wallet backup safely',
            title: 'Make sure to return your wallet backup to a secure, private place',
            description: 'No one can recover your backup if you lose it—not even Trezor Support.',
        },
        checkBackupUnsupportedModelScreen: {
            title: 'To check your backup, use the web application.',
            subtitle: 'Check backup for {deviceModel} is not supported in the mobile app.',
            redirectButton: 'Continue to Trezor Suite for Web',
            laterButton: "I'll do it later",
            step1: 'Go to Trezor Suite for Web using the button below.',
            step2: 'Complete check backup in your browser.',
            step3: 'Start using your Trezor with\nTrezor Suite.',
        },
        checkBackupSupportScreen: {
            title: "We're here to help",
            description: 'Reach out to our support team for assistance with this issue.',
            button: 'Contact Trezor Support',
        },
        checkBackupFailScreen: {
            title: 'The wallet backup entered is invalid',
            description:
                "Check for any typos and try again.\nIf you're still having issues, contact Trezor Support.",
            supportButton: 'Get help',
        },
        cancelAlert: {
            title: 'Cancel wallet backup check?',
            description: 'You can restart anytime.',
            primaryButton: 'Yes, cancel',
            secondaryButton: 'Continue checking',
        },
    },
    moduleConnectDevice: {
        crossroads: {
            bluetooth: {
                title: 'Connect <bold>Trezor Safe 7</bold>',
                subtitle: 'via Bluetooth',
            },
            cable: {
                title: 'Connect <bold>any Trezor</bold>',
                subtitle: 'via cable',
            },
        },
        connectAndUnlockScreen: {
            title: 'Connect & unlock\nyour Trezor',
            status: 'Checking for connected Trezors...',
        },
        turnOnAndUnlockScreen: {
            title: 'Turn on & unlock\nyour Trezor Safe 7',
            status: {
                adapterDisabled: 'Bluetooth is turned off',
                scanning: 'Scanning for nearby Trezors',
            },
        },
        pinScreen: {
            title: 'Enter PIN\non your Trezor',
            form: {
                title: {
                    current: 'Enter PIN',
                    new: 'Enter new PIN',
                    confirm: 'Re-enter new PIN',
                },
                entered: 'Entered',
                digits: 'digits',
                keypadInfo: 'Follow the keypad layout on your Trezor',
                submitButton: 'Confirm',
                submitting: 'Verifying PIN',
                processing: 'Processing',
            },
            wrongPinAlert: {
                title: 'Incorrect PIN',
                description:
                    'You have 16 PIN attempts remaining. \nIf all attempts fail, your Trezor will be erased.',
                button: {
                    tryAgain: 'Try again',
                    help: 'Get PIN help',
                },
            },
        },
        connectingDeviceScreen: {
            title: 'Connecting',
            hodlOn: 'Hodl on tight',
        },
        helpModal: {
            connect: {
                title: 'Don’t see your Trezor?',
                hint1: 'Make sure your Trezor is turned on and unlocked',
                hint2: 'Use a different USB cable',
                hint3: 'Connect your Trezor to a different mobile device or computer',
                contactSupportButton: 'Contact Trezor Support',
            },
            pairing: {
                hints: {
                    title: 'Your Trezor needs to be in pairing mode',
                    description: 'This window will close as soon as we detect your Trezor.',
                    stillNotWorkingButton: "It's still not working",
                },
                settings: {
                    title: 'Check if your Trezor appears in phone settings',
                    description: 'If not, pair your Trezor again.',
                    goToSettingsButton: 'Go to Bluetooth settings',
                    pairAgainButton: 'Pair again',
                },
            },
        },
        pinCanceledDuringDiscovery: {
            title: "Some balances haven't been loaded.",
            subtitle: 'Unlock your Trezor to finish loading your balances.',
            button: 'Enter PIN',
        },
    },
    moduleConnectPopup: {
        confirm: 'Confirm',
        noConnectedApps: 'No connected apps',
        noConnectedAppsDescription:
            'Use your Trezor with third-party apps and wallets to manage your assets.',
        grantPermission: {
            title: 'Grant permissions',
            message:
                'This app wants to connect with Trezor Suite and needs the following permissions.',
        },
        permissions: {
            title: 'Permissions',
            none: 'No permissions requested',
            coinHeading: '{coin} access',
            deviceHeading: 'Device access',
            read_address: 'View receive addresses',
            read_xpub: 'Access extended public keys (XPUBs)',
            read_account_info: 'View account balances and transaction history',
            read_features: 'Read device features',
            sign: 'Allow transaction and data signing on Trezor',
            sign_message: 'Allow message signing on Trezor',
            verify_message: 'Verify signed messages',
            management: 'Change device settings',
            push_tx: 'Broadcast transactions to the blockchain',
            internal: 'Internal use only',
            read: 'Access public keys from your Trezor device',
            write: 'Allow transaction and data signing on Trezor',
            read_settings: 'Read device settings',
        },
        simulation: {
            reviewTransaction: 'Review transaction',
            simulation: 'Simulation',
            simulationPoweredBy: 'Simulation powered by {provider}',
            simulationStatusError: 'Unable to simulate transaction. Proceed at your own risk.',
            simulationStatusWarning:
                'This transaction appears suspicious. Make sure you trust the source before continuing.',
            simulationStatusMalicious:
                'Warning: this transaction looks malicious. We recommend you do not proceed with this app.',
            disclaimerOverride: 'Ignore warning and continue',
            contractInfo: 'Contract info',
            feeInfo: 'Fee info',
            protocol: 'Protocol',
            address: 'Address',
            contractFunction: 'Contract function',
            sendingAsset: 'Sending {amount}',
            receivingAsset: 'Receiving {amount}',
            crossChainAsset: '{amount} on {chain}',
        },
        optional: 'Optional',
        alwaysAllow: 'Always allow for this app',
        confirmAddress: {
            title: 'Confirm address',
            message: 'Compare the original address with what’s on your Trezor.',
        },
        exportAccounts: {
            title: 'Export accounts',
            message:
                'The following accounts from {passphraseWalletLabel} on {deviceLabel} will be shared with {thirdParty}. Your private keys stay secure and are never exposed.',
        },
        connectionStatus: {
            loading: 'Loading...',
            discoveryRunning: 'Discovery running...',
        },
        errors: {
            requestFailed: 'Request failed',
            deviceNotConnected: 'Device not connected.',
            invalidCallback: 'Invalid callback URL',
            invalidParams: 'Invalid parameters from calling app',
            versionUnsupported: 'Unsupported version. Update your Trezor Suite app.',
            methodNotAllowed: 'Method not allowed for security reasons.',
            methodCanceled: 'Call canceled by user.',
            unknownError: 'Unknown error occurred ({code}).',
        },
        trezorConnect: {
            title: 'Trezor Connect',
            forget: 'Forget',
            retry: 'Retry',
        },
        walletConnect: {
            title: 'WalletConnect',
            message:
                "We couldn't verify the authenticity of this request. Ensure you trust the source before proceeding.",
            pasteFromClipboard: 'Paste from clipboard',
            scanQR: 'Scan WalletConnect QR code',
            disconnect: 'Disconnect',
            switchAccount: 'Switch account',
            app: 'App',
            requestedNetworks: 'Requested networks',
            selectedAccount: 'Selected account',
            serviceStatus: {
                verified: 'Verified service',
                unknown: 'Unknown service',
                dangerous: 'Dangerous service',
            },
            errors: {
                requestExpired: 'This request has expired. Return to the app and try again.',
                isScam: 'We detected a scam attempt and blocked it for your safety.',
                unableToVerify:
                    "We couldn't verify the authenticity of this request. Ensure you trust the source before proceeding.",
                requiredNetworksNotActivated:
                    'Some required networks are inactive. Activate them to use all app features.',
                noNetworksActivated:
                    'To connect to the app, activate at least one supported network in Settings.',
            },
        },
        bottomSheets: {
            confirmOnDeviceMessage: 'Go to your device and verify the details of the operation.',
        },
    },
    moduleDevice: {
        incompatibleFirmwareModalAppendix: {
            title: 'Follow these steps',
            lines: {
                '1': '1. Connect your Trezor to the Trezor Suite desktop app',
                '2': '2. Go to device settings',
                '3': '3. Update firmware',
            },
        },
        noSeedModal: {
            title: 'Your Trezor needs to be set up.',
            description:
                'Trezor setup is currently not available with the Trezor Suite mobile app.',
            primaryButton: 'Continue to Trezor Suite for Web',
            appendix: {
                title: 'What to do now?',
                lines: {
                    '1': 'Go to Trezor Suite for Web using the button below.',
                    '2': 'Finish device setup in your browser.',
                    '3': 'Start using your Trezor with Trezor Suite.',
                },
            },
        },
        noSeedWithFWModal: {
            title: 'Firmware installed.\nContinue in your browser to finish device setup.',
            description:
                'Follow the instructions in your browser and come back once setup is complete.',
            primaryButton: 'Finish setup',
        },
        genericErrorModal: {
            title: 'Reconnect your Trezor',
            description:
                'We’ve encountered an unexpected error. If the problem persists, contact Trezor Support.',
            buttons: {
                reconnect: 'Reconnect Trezor',
                help: 'Contact Trezor Support',
            },
        },
        unacquiredDeviceModal: {
            title: 'Connected Trezor is being used by another application.',
            description: "Trezor can't be used by multiple applications.",
            button: 'Use Trezor here',
            appendix: {
                bullet1: 'Close other apps that may be using your Trezor.',
                bullet2: 'Reconnect your Trezor',
            },
        },
        unsupportedFirmwareModal: {
            title: 'The connected Trezor device needs an update',
            description:
                'To continue using your Trezor with this app, update it using Trezor Suite for Desktop or Web.',
        },
        noBackupModal: {
            title: "Your Trezor isn't backed up.",
            subtitle: 'If your Trezor is lost or damaged, your funds may be irreversibly lost.',
            cta: 'Create wallet backup',
            continue: 'Continue anyway',
        },
        toasts: {
            firmwareRevisionCheckOtherError: "Firmware authenticity check couldn't be performed.",
        },
        alerts: {
            lowBattery: {
                title: 'Charge your Trezor before continuing',
                description:
                    'Charge your Trezor to at least {percentage}% to prevent interruptions.',
            },
        },
        confirmOnDeviceSheetTitle: 'Confirm on Trezor',
    },
    moduleDeviceBootloaderMode: {
        bootloaderScreen: {
            factoryResetCard: {
                title: 'Forgot your PIN or just want to reset your Trezor?',
                description: 'This will erase all data on your Trezor. Proceed with caution.',
                buttonTitle: 'Factory reset',
            },
            reconnectCard: {
                title: 'Want to see your dashboard?',
                description:
                    'If you want to see your dashboard, simply reconnect & unlock your Trezor.',
            },
        },
    },
    moduleDeviceSettings: {
        sectionTitles: {
            general: 'General',
            security: 'Security',
            dangerZone: 'Danger area',
        },
        changeDeviceName: {
            title: 'Rename your Trezor',
            validations: {
                noSpecialCharacters: 'Name contains unsupported characters.',
                maxLengthInfo: 'Name can be up to 16 characters.',
                englishLettersOnly:
                    'Enter a name using English letters, numbers, and supported special characters.',
            },
            submitButton: 'Confirm',
            loadingSuccessScreen: {
                title: 'Device name changed',
            },
        },
        connection: {
            title: 'Device connection',
            description: 'Manage your Trezor connection settings',
        },
        autoConnect: {
            title: 'Auto-connect',
            description:
                'Trezor will connect automatically without having to confirm every connection.',
            successToast: 'Auto-connect turned on',
            errorToast: 'Auto-connect failed to turn on',
        },
        forgetDevice: {
            title: 'Forget device',
            description:
                'Permanently delete all data related to your Trezor from this phone, including Bluetooth pairing and connection settings.',
            info: {
                title: 'Forget this Trezor?',
                list: {
                    item1: 'Trezor Suite will forget this Trezor.',
                    item2: 'Your Trezor will be disconnected and its Bluetooth pairing removed.',
                    item3: "Nothing on your Trezor is erased, and your funds aren't affected.",
                },
                submitButton: 'Forget device',
            },
            guide: {
                title: 'Remove from Bluetooth settings',
                step1: {
                    header: 'On your phone',
                    description:
                        'Go to <link>Bluetooth settings</link> and remove your Trezor. If not, you might have trouble pairing it again in the future.',
                },
                step2: {
                    header: 'On your Trezor',
                    description:
                        'Go to Pair & Connect and remove your phone. This will prevent connection errors later.',
                },
                continueButton: "I've removed it",
            },
            finish: {
                title: 'Finish removing this Trezor',
                subtitle: 'Disconnect your Trezor from your phone.',
            },
            successToast: 'Device forgotten',
        },
        pinProtection: {
            title: 'PIN',
            content: 'Set a strong PIN to secure your device and assets.',
            alertBoxTitle: "Your PIN isn't set",
            cardSubtitle: {
                enable: 'Set a PIN for your Trezor',
                changeOrRemove: 'Change or remove PIN',
            },
            pictograms: {
                enable: {
                    title: "Your PIN isn't set",
                    subtitle: 'Set a strong PIN to keep your Trezor safe from unauthorized access.',
                },
                change: {
                    title: 'Your PIN is set',
                },
            },
            actions: {
                enable: {
                    success: 'PIN enabled',
                    canceled: 'Enable PIN canceled',
                },
                change: {
                    success: 'PIN changed successfully',
                    canceled: 'Change PIN canceled',
                },
                disable: {
                    success: 'PIN disabled',
                    canceled: 'Disable PIN canceled',
                },
            },
            errors: {
                pinInvalid: 'The PIN you’ve entered is incorrect.',
                pinMismatch: "The PINs you’ve entered don't match.",
            },
            buttons: {
                setPin: 'Set PIN',
                changePin: 'Change PIN',
                removePin: 'Remove PIN',
            },
        },
        backupAndPassphrase: {
            title: 'Wallet backup & passphrase',
            description: 'Check wallet backup & enable passphrase wallets',
        },
        passphrase: {
            title: 'Use Passphrase wallets',
            description:
                'Add a passphrase to create a separate, extra-secure wallet. Each Passphrase wallet is unique and only accessible with its own passphrase.',
        },
        checkBackup: {
            title: 'Check wallet backup',
            subtitle: 'Perform a simulated recovery to verify your wallet backup.',
        },
        authenticity: {
            title: 'Device authenticity check',
            subtitle:
                "This check is essential to ensure your device's reliability, integrity, and secure use.",
            content: 'Check the integrity of the device',
            info: {
                item1: 'This confirms that the secure hardware inside your device is genuine.',
                item2: 'Once your Trezor has passed this check and been verified, you’re all set.',
                letsDoItButton: "Let's do it",
            },
            success: {
                title: 'Device authenticity check passed',
                subtitle: 'Your {deviceName} is genuine & safe to use.',
            },
            toast: {
                canceled: 'Device authenticity check canceled',
                error: 'Unable to authenticate your device: {error}',
                failed: 'Device authenticity check failed: {error}',
            },
        },
        wipeDevice: {
            title: 'Wipe device',
            subtitle:
                'Permanently delete all data from your Trezor, including your private keys and PIN.',
            confirmationCards: {
                eraseAllData: {
                    title: 'Erase all data',
                    description:
                        "All data on your Trezor will be erased. This action can't be undone.",
                },
                walletBackup: {
                    title: 'Wallet backup',
                    description:
                        'Make sure you have your wallet backup. You won’t be able to recover access to your assets without it.',
                },
            },
            loadingSuccessScreen: {
                wipedTitle: 'Trezor wiped successfully',
                factoryResetTitle: 'Trezor reset',
            },
            factoryResetScreen: {
                title: 'Factory reset',
                description: 'This will erase all data on your Trezor. Proceed with caution.',
            },
        },
        firmware: {
            title: 'Firmware',
            subtitle: "Firmware is your Trezor's operating system.",
            updateFirmwareButton: 'Update firmware',
            noBackupAlert: {
                title: 'Are you sure you want to proceed without a backup?',
                description:
                    'In the unlikely event of a firmware update issue, you may need your wallet backup to restore access. Check your wallet backup before you continue.',
                primaryButton: 'No, create wallet backup',
                secondaryButton: 'Yes, update firmware',
            },
        },
    },
    moduleReceive: {
        receiveTitle: 'Receive',
        receiveDescription: '{assetName} on {networkName}',
        screenTitle: '{coinSymbol} Receive address',
        deviceCancelError: 'Address confirmation canceled.',
        destinationTag:
            "When sending {coinSymbol} to Trezor, your online exchange may require a memo/destination tag, but Trezor doesn't. Enter any random number to proceed. <link>Learn more</link>",
        tabs: {
            assets: 'Assets',
            accounts: 'Accounts',
        },
        assetList: {
            myAssets: 'My assets',
            allAssets: 'All assets',
        },
        search: {
            noAssets:
                'If the token uses a network supported by Trezor Suite, you can receive it using that network account instead.',
            noAccounts: 'Check your spelling or enable more networks to expand your search.',
            viewAccounts: 'View accounts',
            placeholders: {
                assets: 'Search by name or symbol',
                accounts: 'Search accounts',
            },
        },
        discovery: {
            title: 'Getting your accounts ready',
            subtitle: 'Turning on the {networkName} network and checking for your accounts.',
        },
        receiveAddressCard: {
            alert: {
                longCardanoAddress:
                    "This Cardano (ADA) address is too long to fit on your Trezor's screen. Scroll on both screens to view and confirm it.",
                sharedAssetsAndTokens:
                    'The receive address is the same for all assets and tokens in this account.',
                token: 'Your receive address is your {networkName} address',
                success: 'The receive address has been confirmed on your Trezor.',
            },
            unverifiedWarning: {
                portfolioTracker: {
                    title: 'receive address',
                    subtitle:
                        'For added security, connect your Trezor to verify the receive address.',
                },
                viewOnly: {
                    title: 'Verify the receive address on your Trezor',
                    subtitle:
                        'To prevent phishing attacks, verify the receive address on your Trezor.',
                },
            },
            viewOnlyWarning: {
                title: 'Receive address can’t be verified',
                description: 'To confirm the receive address, connect your Trezor.',
                primaryButton: 'Continue without verifying',
                secondaryButton: 'Back',
            },
            deviceHint: {
                description:
                    'Verify that this receive address matches the address on your Trezor exactly.',
            },
            showAddress: {
                button: 'Show full address',
                buttonTracker: 'Show address',
                learnMore: 'Learn more about verifying addresses',
            },
        },
        deviceCompromisedScreen: {
            title: 'Receiving is disabled',
        },
        addressActions: {
            verify: 'Verify',
            copyAddress: 'Copy Address',
            saveQRCodeImage: 'Save to photos',
            shareQRCodeImage: 'Share',
            qrCodeSavedToPhotos: 'QR code saved to photos.',
            qrCodeCopiedToClipboard: 'QR code copied to clipboard.',
            photoPermissionDenied: {
                title: 'Photo access denied',
                description: 'Allow photo access in settings to save QR codes.',
                openSettings: 'Open settings',
            },
        },
        addressCopiedBottomSheet: {
            title: 'Address copied.',
            subtitle: 'Verify before you receive.',
            steps: {
                pasteAddress:
                    'Paste the address into the exchange or app from where you will receive the funds.',
                verifyAddress: 'Verify the pasted address against your Trezor for maximum safety.',
            },
            buttons: {
                verifyOnTrezor: 'Verify on Trezor',
                skipVerification: 'Skip verification',
            },
        },
        addressSharedBottomSheet: {
            title: 'Verify the shared address',
            subtitle: 'Verify the address you just shared against your Trezor for maximum safety.',
        },
        addressVerificationScreen: {
            pastedTitle: 'Compare the pasted address against your Trezor',
            sharedTitle: 'Compare the shared address against your Trezor',
            verifiedTitle: 'Check the address on your Trezor',
        },
        bottomSheets: {
            addressMismatch: {
                title: "Address doesn't match?",
                description:
                    'The receive address shown on the app should match the one on your Trezor device.',
                remember: 'Keep in mind:',
                trustDevice:
                    "Always trust your Trezor's screen, it never lies. Your mobile may be vulnerable to hacks and security breaches.",
                contactSupport:
                    'For any security concerns about your app or device, contact Trezor Support.',
                reportIssueButton: 'Report security issue',
            },
        },
        addressList: {
            title: 'Receive addresses',
            unused: 'Unused',
            generateButtonAccessibilityLabel: 'Generate new address',
            openButtonAccessibilityLabel: 'Show receive addresses',
        },
        addressDetail: {
            title: 'Address details',
            unused: 'Unused address',
            received: 'received',
            reuseWarning:
                "Don't reuse this address for receiving funds. It reduces your privacy. <link>Learn more.</link>",
        },
    },
    moduleSettings: {
        getTrezorCta: {
            title: "Don't have a Trezor yet?",
            subtitle:
                'Secure your crypto offline and unlock its full potential with Trezor hardware wallets.',
            bullets: {
                security: '100% open-source code & design',
                app: 'Secure crypto app for mobile & desktop',
                setup: 'Easy to set up & simple to recover',
            },
            button: 'Get Trezor',
        },
        items: {
            general: {
                title: 'General',
                preferences: {
                    title: 'Preferences',
                    subtitle: 'Set app preferences and theme',
                },
                privacy: {
                    title: 'Privacy & security',
                    subtitle: 'Enable biometric authentication and set data preferences',
                },
                support: {
                    title: 'Support',
                    subtitle: 'Get troubleshooting tips and answers to FAQs',
                },
                trading: {
                    titleInactive: 'Enable trading',
                    subtitleInactive: 'Confirm your country of residence',
                    title: 'Trading',
                    subtitle: 'Country of residence',
                },
            },
            features: {
                title: 'Features',
                devUtils: {
                    title: 'DEV utils',
                    subtitle: 'Only for devs and internal testers.',
                },
                ejectWallets: {
                    title: 'Eject wallets',
                    subtitle: 'Hide your wallets when you disconnect your Trezor',
                },
                networks: {
                    title: 'Networks',
                    subtitle: 'Enable networks to receive assets',
                },
                suiteSync: {
                    title: 'Suite Sync',
                    subtitle: 'Sync data across your devices',
                    screenSubtitle:
                        'Name your wallets, personalize accounts, and label transactions.',
                    toggleDescription:
                        'Keeps your data up to date on all your devices. Your data stays local and syncs only with devices you approve.',
                    relayUrl: {
                        serverType: {
                            label: 'Server',
                            default: 'Trezor (default)',
                            custom: 'Custom',
                        },
                        customUrlInput: {
                            label: 'Custom server URL',
                            required: 'This field is required',
                            invalidUrl: 'Enter a valid URL',
                        },
                        saved: 'Server settings saved.',
                    },
                },
                security: {
                    title: 'Security',
                    subtitle: 'Protect your transactions',
                },
                advanced: {
                    title: 'Advanced',
                    subtitle: 'Enable expert features for advanced users',
                },
                experimental: {
                    title: 'Experimental',
                    subtitle: 'Get early access to new features',
                },
            },
            connections: {
                title: 'Connections',
                trezorConnect: {
                    title: 'Trezor Connect',
                },
                walletConnect: {
                    title: 'WalletConnect',
                    add: 'Add WalletConnect',
                },
            },
        },
        faq: {
            legal: {
                label: 'Legal',
                termsAndConditions: 'Terms & conditions',
                privacyPolicy: 'Privacy policy',
            },
            needHelp: {
                label: 'Get more help',
                support: 'Trezor Support',
                appLog: 'Application log',
                contactSupportAlert: {
                    title: 'Get faster support',
                    toggleLabel: 'Temporarily share system info',
                    description:
                        'Securely share your firmware version, Trezor Suite version, and hardware wallet model with Trezor Support so we can resolve your issue faster. Your balances and account details are never shared.',
                    primaryButton: 'Contact Trezor Support',
                },
            },
            bluetoothEnabled: {
                android: {
                    '3': {
                        answer: {
                            subtitle:
                                "If you're having trouble connecting your Trezor and your mobile device, try the following:",
                            cabled: {
                                title: 'For cabled connections:',
                            },
                            wireless: {
                                '0': 'Check the devices are in close proximity',
                                '1': 'Make sure Bluetooth is enabled on both devices',
                                '2': 'Remove old Trezor device Bluetooth connections',
                                '3': 'Restart your device(s)',
                                '4': 'Turn Bluetooth on/off again on your mobile device',
                                '5': 'Forget and re-pair the devices',
                                '6': 'Update Trezor firmware and your mobile device OS',
                                title: 'For wireless connections:',
                            },
                            footer: "If you're still having issues, contact <link>Trezor Support</link>.",
                        },
                    },
                    '4': {
                        answer: {
                            '4': 'Trezor Safe 7: all versions',
                        },
                    },
                },
                ios: {
                    '0': {
                        question: 'Can I connect my Trezor to Trezor Suite on Mobile?',
                        answer: "Yes, you can connect your Trezor Safe 7 and use the app to manage your crypto. The app works as a companion to the desktop version of Trezor Suite. As we add more features, it'll become a standalone mobile application to manage your crypto funds on the go.",
                    },
                    '1': {
                        question:
                            'What is the difference between Portfolio Tracker and Connected Trezor functionality?',
                        answer: 'Portfolio Tracker helps you monitor your account balances without having to physically connect your Trezor device. Simply sync your asset addresses and keep track of your crypto on the go. You can also combine asset addresses from multiple wallets or Trezor devices to track your whole portfolio in one place. Connecting your Trezor allows you to manage your funds protected by the device. You can verify receive addresses and check your balances and transactions.',
                    },
                    '2': {
                        question: 'What are public keys (XPUB) and receive addresses?',
                        answer: 'An XPUB is a master public key for hierarchical deterministic wallets, generating multiple child keys and receive addresses for improved privacy. Ethereum uses a single, unchanging address for all transactions. For Ethereum, share only your address, while keeping your private key secure.',
                    },
                    '3': {
                        question: "My Trezor device can't connect",
                        answer: {
                            '0': 'Check the devices are in close proximity',
                            '1': 'Make sure Bluetooth is enabled on both devices',
                            '2': 'Remove old Trezor device Bluetooth connections',
                            '3': 'Restart your device(s)',
                            '4': 'Turn Bluetooth on/off again on your mobile device',
                            '5': 'Forget and re-pair the devices',
                            '6': 'Update Trezor firmware and your mobile device OS',
                            subtitle:
                                "If you can't connect your Trezor to your phone, try these steps:",
                            footer: "If you're still having issues, contact <link>Trezor Support</link>.",
                        },
                    },
                    '4': {
                        question:
                            'Which firmware versions are supported by Trezor Suite on Mobile?',
                        answer: 'Trezor Safe 7: all versions',
                    },
                    '5': {
                        question: "Why don't I see my asset listed?",
                        answer: "Trezor Suite on Mobile currently supports a limited number of cryptocurrencies. If your asset isn't listed, it may not be compatible with the app. However, Trezor regularly adds support for new assets and tokens, so check back periodically to see what's been added.",
                    },
                    '6': {
                        question: 'What does the graph display?',
                        answer: "The graph displays the price history of your portfolio's synced assets over a specified period. You can adjust the time period by selecting a different range on the bottom of the graph.",
                    },
                    '7': {
                        question: 'What is the auto-eject wallets feature?',
                        answer: "The auto-eject wallets feature automatically hides all wallets from the app when your Trezor is disconnected.\nIf disabled, you can continue viewing your balances and transaction history without connecting your Trezor. To move funds or confirm transactions, you'll always need to connect your device.",
                    },
                },
            },
            usbEnabled: {
                '0': {
                    question: 'Can I connect my Trezor to Trezor Suite?',
                    answer: 'Yes, all Trezor devices work with Android. Trezor Safe 7 also works with iOS via Bluetooth. The mobile app is continuously being improved to bring more features and make it a standalone application to manage your {coinLabel} funds.',
                },
                '1': {
                    question:
                        'What is the difference between Portfolio Tracker and Connected Trezor functionality?',
                    answer: 'Portfolio Tracker helps you monitor your portfolio balances without having to connect your Trezor device. Simply sync your asset addresses and you can keep track of your balances on the go. You can also combine asset addresses from multiple wallets or Trezor devices to track your whole portfolio in one place. Connecting a Trezor allows you to manage your funds associated with the device. You can verify receive addresses and check your balances and transactions.',
                },
                '2': {
                    question: 'What is a public key (XPUB) or a receive address?',
                    answer: 'An XPUB is a master public key for hierarchical deterministic wallets, generating multiple child keys and receive addresses for improved privacy. Ethereum uses a single, unchanging address for all transactions. For Ethereum, share only your address, while keeping your private key secure.',
                },
                '3': {
                    question: "My Trezor device can't connect",
                    answer: {
                        '0': 'Reconnect your Trezor',
                        '1': 'Use a different USB data cable',
                        '2': 'Use a different mobile device',
                        '3': "Enable connection for Trezor Suite via your phone's system message",
                    },
                },
                '4': {
                    question: 'Which firmware versions are supported by Trezor Suite on Mobile?',
                    answer: {
                        '0': 'Trezor Model One: from version 1.12.1',
                        '1': 'Trezor Model T: from version 2.6.3',
                        '2': 'Trezor Safe 3: from version 2.6.3',
                        '3': 'Trezor Safe 5: from version 2.7.2',
                    },
                },
                '5': {
                    question: "Why don't I see my asset listed?",
                    answer: "Trezor Suite currently supports a limited number of cryptocurrencies. If your asset is not listed, it may not be compatible with the app. However, Trezor regularly adds support for new assets, so check back periodically to see what's been added.",
                },
                '6': {
                    question: 'What does the graph display?',
                    answer: "The graph in Trezor Suite displays the price history of your portfolio's synced assets over specified time period. You can adjust the time period by selecting a different range on the bottom of the graph.",
                },
                '7': {
                    question: 'What is the “Eject wallets” feature?',
                    answer: "The auto-eject wallets feature automatically hides all wallets from the app when your Trezor is disconnected.\nIf disabled, you can continue viewing your balances and transaction history without connecting your Trezor. To move funds or confirm transactions, you'll always need to connect your device.",
                },
            },
            trading: {
                question: 'What trading features are available?',
                answer: "With a connected Trezor you're able to carry out key trade features in Trezor Suite on mobile. Learn more about trading crypto on the <link>Trezor Knowledge Base</link>.",
            },
        },
        preferences: {
            title: 'Preferences',
            fiatCurrencyLabel: 'Currency',
            bitcoinUnitsLabel: 'Bitcoin units',
            languageLabel: 'Language',
            theme: {
                label: 'Theme',
                standard: 'Standard',
                dark: 'Dark',
                system: 'System',
            },
        },
        aboutUs: {
            title: 'About Trezor Suite',
            text: 'Manage your assets securely with Trezor Suite. Buy, sell, send, receive, and swap assets, or earn rewards through staking and DeFi yield. Track your balances anytime, even without your Trezor connected.',
            followUs: 'Follow us',
            lastCommitHash: 'Last commit hash: {lastCommitHash}',
            body: 'Manage your assets securely with Trezor Suite. Buy, sell, send, receive, and swap assets, or earn rewards through staking and stablecoin yield. Track your balances anytime, even without your Trezor connected.',
        },
        privacyAndSecurity: {
            title: 'Privacy & security',
            analyticsSwitch: {
                title: 'Usage data',
                subtitle:
                    'All collected data is anonymous and is only used to improve the Trezor ecosystem.',
            },
            biometrics: {
                title: 'Biometric authentication',
                subtitle: 'Use facial or fingerprint verification to unlock Trezor Suite.',
            },
            discreetMode: 'Discreet mode',
        },
        networks: {
            title: 'Networks',
            subtitle:
                'Enable networks to buy or receive assets. Disable unused networks for faster loading.',
        },
        networkBackends: {
            title: '{networkName} backend',
            description: 'Connect to a custom backend server for enhanced privacy.',
            server: {
                title: 'Backend server',
                status: {
                    connected: 'Connected',
                    disconnected: 'Disconnected',
                },
                serverType: {
                    label: 'Server type',
                    defaultLabel: 'Trezor (default)',
                },
                serverAddress: {
                    label: 'Server address',
                    hint: 'Format: {example}',
                },
                connectButton: 'Connect',
                invalidFormat: 'Invalid server address format.',
                unableToConnect: {
                    clearnet: "Can't connect to the server. Check the address and connection.",
                    tor: 'Can’t connect to the server. Check the address and make sure Orbot is running.',
                },
                chainMismatch:
                    'This server is for a different network. Expected chain ID {expected}, got {actual}.',
            },
            explorer: {
                title: 'Explorer',
                badge: {
                    default: 'Default explorer',
                    custom: 'Custom explorer',
                },
                labels: {
                    base: 'Root URL',
                    tx: 'Transaction path',
                    address: 'Address path',
                    nft: 'NFT path',
                    token: 'Address path',
                    queryString: 'Query string',
                },
                setToDefaultButton: 'Set to default',
                invalidValue: 'Invalid value',
            },
            closeAction: {
                title: 'Discard changes?',
                description: 'Any unsaved changes will be lost.',
                discardButton: 'Discard',
                continueEditingButton: 'Keep editing',
            },
            connectionInfo: {
                title: 'Connection info',
                connectedTo: 'Connected to',
                blockHash: 'Block hash',
                blockHeight: 'Block height',
                backendVersion: 'Backend version',
                disconnected:
                    'Failed to connect to the backend server. Check your internet connection, verify your custom backend address, reconnect your device, and make sure {networkName} is enabled in Settings.',
            },
            servers: {
                title: 'Backend server',
                status: {
                    connected: 'Connected',
                    disconnected: 'Disconnected',
                },
                serverType: {
                    label: 'Server type',
                    defaultLabel: 'Trezor (default)',
                },
                serverAddress: {
                    label: 'Server address',
                    hint: 'Format: {example}',
                },
                connectButton: 'Connect',
                invalidFormat: "Server address format isn't valid.",
                unableToConnect: {
                    clearnet: 'Unable to connect to the server. Check the address and connection.',
                    tor: 'Can’t connect to the server. Check the address and make sure Orbot is running.',
                },
            },
        },
        coinEnabling: {
            unsupportedSubtitle: 'Not supported on this device',
            labels: {
                testnets: 'Testnet networks',
                tokens: 'Including tokens',
                tokensAndStaking: 'Including tokens & staking',
                more: '+more',
            },
            toasts: {
                coinEnabled: 'Connect your Trezor to load {coin}',
            },
            oneNetworkSymbolAlert: {
                title: 'You need to keep at least 1 network enabled at all times.',
                description: "Otherwise the app won't show you anything.",
            },
            bottomNote:
                "Didn't find what you're looking for? Make sure the token uses one of the listed networks.",
        },
        viewOnly: {
            wallet: {
                standard: 'Standard wallet',
                defaultPassphrase: 'Passphrase wallet #{index}',
            },
            connected: 'Connected',
            disconnected: 'Disconnected',
            autoEject: {
                title: 'Eject wallets',
                subtitle:
                    "Your balances remain visible when you disconnect your Trezor. Enable auto-eject to hide them. Assets can't be moved without a connected Trezor.",
                switch: {
                    title: 'Auto-eject wallets',
                    description: 'Automatically eject all wallets when you disconnect your Trezor.',
                    alert: {
                        disconnectedTrezorTitle: 'Enable auto-eject to hide your balances',
                        connectedTrezorTitle:
                            'Enable auto-eject to hide your balances when you disconnect your Trezor',
                        primaryButtonTitle: 'Enable auto-eject',
                        titleNoConnectedTrezor: 'Enable auto-eject to hide your balances',
                        titleConnectedTrezor: 'when you disconnect your Trezor',
                    },
                },
                toast: {
                    walletsEjected: 'Wallets ejected',
                    walletEjected: 'Wallet ejected',
                    walletsWillBeEjected: 'Wallets are ejected when your Trezor disconnects',
                },
                alert: {
                    title: 'Your balances remain visible when your Trezor is disconnected',
                    subtitle:
                        "You can eject your wallets anytime. Assets can't be moved without a connected Trezor.",
                    primaryButtonTitle: 'Got it',
                    secondaryButtonTitle: 'Auto-eject wallets',
                    successToast: 'Wallets eject when your Trezor disconnects',
                },
            },
        },
        security: {
            title: 'Security',
            mevProtection: {
                title: 'MEV protection',
                subtitle:
                    'Stay safe and secure fair prices by preventing others from interfering with your transactions.',
            },
            dustPhishing: {
                title: 'Dust phishing protection',
                subtitle: 'Hide suspicious micro transactions from your transaction history.',
                enableProtection: 'Enable protection',
                dustThresholdTitle: 'Dust phishing threshold',
                dustThresholdDescription:
                    'Transactions below this amount are marked as suspicious and hidden.',
                save: 'Save',
                placeholder: 'Enter dust threshold in USD',
                errors: {
                    empty: 'Dust threshold required',
                    number: 'Enter a valid number',
                    positive: 'Dust threshold must be a positive number',
                },
            },
        },
        advanced: {
            title: 'Advanced',
            authenticityChecks: {
                buttonTurnOff: 'Turn off',
                buttonTurnOn: 'Turn on',
                buttonLearnMore: 'Learn more',
                toastOn: 'Device authenticity check turned on',
                toastOff: 'Device authenticity check turned off',
                turnOff: {
                    content: 'This feature is designed to protect your security.',
                    item1: 'Only continue if your Trezor has successfully passed this check before',
                    item1Explanation:
                        'Using an unverified device could result in the loss of your funds.',
                    item2: 'Only continue if you fully understand the risks and have a valid reason',
                    item2Explanation: 'If unsure, contact Trezor Support for help.',
                    acknowledgement: "I've read and understood the warnings above.",
                    acknowledgementNote: 'Trezor Support will never ask you to turn this off.',
                },
                firmware: {
                    title: 'Firmware authenticity check',
                    subtitle:
                        'Checks that the firmware on your Trezor is genuine before you use the device in Trezor Suite.',
                    turnOffTitle: 'Turn off firmware authenticity check?',
                },
                device: {
                    title: 'Device authenticity check',
                    subtitle:
                        'Verify that your Trezor device is genuine. This helps ensure you never use a compromised or fake device. ',
                    turnOffTitle: 'Turn off device authenticity check?',
                },
            },
            networkReserve: {
                title: 'Network reserve',
                subtitle:
                    'Reserve a small amount of the native token to cover any extra network fees when you send, swap, or sell your assets.',
            },
            addressDisplay: {
                title: 'Spaced address formatting',
                subtitle:
                    'Add spaces to addresses for easier reading. When off, addresses are shown as a continuous string.',
            },
            bitcoinBackends: {
                title: 'Bitcoin backend',
                description: 'Connect to a custom backend server for enhanced privacy.',
                servers: {
                    title: 'Backend server',
                    status: {
                        connected: 'Connected',
                        disconnected: 'Disconnected',
                    },
                    serverType: 'Server',
                    serverTypeDefault: 'Trezor (default)',
                    serverAddress: 'Server address',
                    connectButton: 'Connect',
                    invalidFormat:
                        'Invalid format. Enter the server address in this format: host:port:[t|s].',
                    unableToConnect: {
                        clearnet:
                            'Unable to connect to the server. Check the address and connection.',
                        tor: 'Can’t connect to the server. Check the address and make sure Orbot is running.',
                    },
                },
                closeAction: {
                    title: 'Discard changes?',
                    description: 'Any unsaved changes will be lost.',
                    discardButton: 'Discard',
                    continueEditingButton: 'Keep editing',
                },
                connectionInfo: {
                    title: 'Connection info',
                    connectedTo: 'Connected to',
                    blockHash: 'Block hash',
                    blockHeight: 'Block height',
                    backendVersion: 'Backend version',
                    disconnected:
                        'Connection to the backend server failed. Check your internet connection, verify your custom backend address, reconnect your device, and make sure Bitcoin is enabled in Settings.',
                },
                subtitle: 'Manage backend connections',
            },
            experimentalFeatures: {
                suiteSync: {
                    title: 'Suite Sync',
                },
            },
            testnets: {
                title: 'Testnet networks',
                description:
                    'Send and receive transactions on testnet networks. These assets are for testing purposes only and have no real value.',
            },
            featureFeedback: {
                title: 'Rate your {featureName} experience',
                description:
                    'It takes just a few seconds. Your feedback helps us improve the feature for everyone.',
                rateButton: 'Share feedback',
                dismissButton: 'Dismiss',
                ratingLabel: "How's {featureName} making you feel?",
                descriptionLabel: "Tell us what's working and what's not—we read every reply.",
                submitButton: 'Submit',
            },
        },
        experimental: {
            title: 'Experimental',
            subtitle: 'For experienced users only. Use at your own risk.',
            slip24: {
                title: 'SLIP-24 (clear signing)',
                description:
                    'View transaction details on your Trezor in a human-readable format before confirming.',
            },
            noneAvailable: {
                title: 'None available',
                subtitle: 'No experimental features currently available.',
            },
        },
        appLog: {
            sensitiveDataToggle: {
                title: 'Include sensitive data',
                subtitle:
                    'Enabling this option includes sensitive data including balance, transaction IDs, device labels, device ID, and public addresses in the app log. If your issue is unrelated, keep it disabled.',
            },
            exportButton: 'Export to file',
        },
        availableOn: 'Available on {supportedNetworks}.',
        notSupported: 'Not supported on this Trezor device.',
    },
    moduleOnboarding: {
        welcomeScreen: {
            subtitle: 'Take control.',
            button: "Let's get started",
        },
        analyticsConsentScreen: {
            title: 'Better—with you.',
            subtitle:
                'Help us shape a better experience for you by allowing anonymous data collection.',
            bulletPoints: {
                privacy: {
                    title: 'Your data is private',
                    description:
                        "We don't gather sensitive personal data like balances, transactions, or profile details.",
                },
                dataCollection: {
                    title: 'What we collect',
                    description:
                        'We collect data on app performance, user interaction, and potential technical issues to enhance the user experience.',
                },
            },
            helpSwitchTitle: 'Help us anonymously',
            learnMoreButton: 'More about privacy',
        },
        biometricsScreen: {
            title: 'Biometric authentication',
            description:
                'Enable biometric authentication to prevent unauthorized access to this app.',
            button: {
                notNow: 'Not now',
            },
        },
    },
    moduleDeviceOnboarding: {
        createPinScreen: {
            title: 'Set a PIN for your Trezor',
            subtitle:
                'Use your PIN to unlock your Trezor when\nconnecting it to a phone or computer.',
            cancelAlert: {
                title: 'Cancel PIN setup?',
                description:
                    'We strongly recommend setting a PIN for your Trezor to prevent unauthorized access.',
                cancelButton: 'Yes, cancel',
                retryButton: 'No, set PIN',
            },
        },
        walletBackupSheet: {
            title: 'Wallet backup type',
            timeLabel: 'Time',
            formatLabel: 'Format',
            storageLabel: 'Storage',
            legacyOptionsLabel: 'Legacy options',
            options: {
                'shamir-single': {
                    title: 'Single-share Backup',
                    description: 'Recommended for your Trezor',
                    time: '~10 minutes <bold>total</bold>',
                    format: '1 share (20 words)',
                    storage:
                        'Store your wallet backup in a secure, private place. Never share it with anyone or store it anywhere digital.',
                    callout: 'Upgradable to Multi-share Backup',
                    submitButton: 'Continue with Single-share Backup',
                },
                'shamir-advanced': {
                    title: 'Multi-share Backup',
                    description: 'Designed for experienced users',
                    time: '~10 minutes <bold>per share</bold>',
                    format: '2-16 shares (20 words per share). Select the minimum number of shares required to recover your assets.',
                    storage:
                        'Store your shares separately in secure, private locations, or distribute them to trusted individuals. Never keep all shares together or store them digitally.',
                    callout: 'Extra caution required',
                    submitButton: 'Continue with Multi-share Backup',
                    alertButtonLabel: 'Learn more',
                },
                '12-words': {
                    title: '12-word backup',
                    description: 'Legacy backup type',
                    format: 'Generates a <bold>single set of 12 words</bold> to recover access to your funds.',
                    storage:
                        'Store your wallet backup in a secure, private place. Never share it with anyone or store it anywhere digital.',
                    callout: "This can't be upgraded to a Multi-share Backup.",
                    submitButton: 'Continue with 12-word backup',
                },
                '24-words': {
                    title: '24-word backup',
                    description: 'Legacy backup type',
                    format: 'Generates a <bold>single set of 24 words</bold> to recover access to your funds.',
                    storage:
                        'Store your wallet backup in a secure, private place. Never share it with anyone or store it anywhere digital.',
                    callout: "This can't be upgraded to a Single-share Backup.",
                    submitButton: 'Continue with 24-word backup',
                },
            },
        },
        uninitializedDeviceLandingScreen: {
            noFirmware: {
                title: "Now it's just you\nand your {coinLabel}",
                button: "Let's get started",
            },
            firmware: {
                title: 'Have you used this Trezor before?',
                subtitle:
                    'Firmware is already installed on this Trezor. Continue only if you have used this Trezor before.',
                button: 'Yes, I have',
                noButton: "No, I haven't",
            },
            lookDifferentLabel: 'My device looks different',
        },
        suspiciousDeviceScreen: {
            title: 'Let’s play it safe',
            subtitle:
                'Your Trezor’s security is our top priority. Before using it, reach out to Trezor Support—they’ll guide you through what to do next.',
            bullet1: 'Disconnect your device from your phone.',
            bullet2: 'Avoid using this device or sending any funds to it.',
            bullet3: 'Click below and use the Chat option on the Trezor Support page.',
            contactSupportButton: 'Contact Trezor Support',
        },
        securityCheckScreen: {
            title: 'Security check',
            subtitle: 'We need to confirm your device is safe to use.',
            trustedSource: {
                header: 'Trusted source',
                description:
                    'My device was bought from the official Trezor Shop or a <link>trusted reseller</link>.',
            },
            plasticWrap: {
                header: 'Plastic wrap',
                description:
                    'The clear plastic wrap around the box had the Trezor logo printed on it.',
            },
            packaging: {
                header: 'Packaging',
                description:
                    'The package was sealed and intact, with no signs of tampering before unboxing.',
            },
            securitySeal: {
                header: 'Holographic seal',
                description:
                    'The <link>holographic seal</link> was intact when I unboxed my device.',
                modal: {
                    alertBox:
                        'We sold this Trezor model with two different holographic seals. Both of them are valid.',
                    title: 'Check the holographic seal',
                    paragraph1:
                        'Check that the holographic seal on your device was intact when unboxed, with no peeling, scratches, or damage.',
                    paragraph2: 'Proceed only if the seal was intact and undamaged.',
                },
            },
            declineButton: "I'm not sure",
            step1: {
                header: 'Trusted source',
                description:
                    'My device was bought from the official Trezor Shop or a <link>trusted reseller</link>.',
            },
            step2: {
                header: 'Holographic seal',
                description:
                    'The <link>holographic seal</link> was intact when I unboxed my device.',
                modal: {
                    alertBox:
                        'We sold this Trezor model with two different holographic seals. Both of them are valid.',
                    title: 'Check the holographic seal',
                    paragraph1:
                        'Ensure the holographic seal on your device was intact when unboxed, with no peeling, scratches, or damage.',
                    paragraph2: 'Proceed only if the seal was intact and undamaged.',
                },
            },
            step3: {
                header: 'Packaging',
                description:
                    'The package was sealed and intact, with no signs of tampering before unboxing.',
            },
        },
        deviceAuthenticitySuccessScreen: {
            title: 'Your Trezor is genuine',
            subtitle: 'Your Trezor is now verified and safe to use.',
        },
        deviceTutorialScreen: {
            title: 'Continue with a short tutorial on your Trezor',
            actionLabel: 'Skip',
        },
        createOrRecoverCrossroadsScreen: {
            create: {
                title: 'Create a new wallet',
                subtitle: 'Open a new wallet and secure your assets with a unique wallet backup.',
                button: 'Get started',
            },
            recover: {
                title: 'Recover access to assets',
                subtitle:
                    'Use a new Trezor to recover access to your assets if your previous hardware wallet was lost, stolen, or damaged.',
                button: 'Recover',
            },
        },
        createWalletLoadingScreen: {
            title: "Let's protect your assets with a wallet backup",
        },
        walletBackupTutorialScreen: {
            step1: {
                callout: "What's a wallet backup?",
                title: 'A wallet backup is a list of words that recovers access to your assets',
                description: "You'll be prompted to write it down shortly.",
            },
            step2: {
                callout: 'When do you need your wallet backup?',
                title: 'You’ll need it if your Trezor gets...',
                risks: {
                    stolen: 'Stolen',
                    lost: 'Lost',
                    damaged: 'Damaged',
                },
            },
            step3: {
                callout: 'How do your wallet backup and Trezor differ?',
                title: 'Each has its own role',
                section1: {
                    title: 'Trezor',
                    description: 'Confirms transactions',
                    bullet1: 'Manage assets with the Trezor Suite app.',
                    bullet2: 'Secures access to your assets.',
                },
                section2: {
                    title: 'Wallet backup',
                    description: 'Restores access to assets',
                    bullet1:
                        'Use your wallet backup to recover access to your assets if something happens to your Trezor.',
                },
            },
            step4: {
                callout: 'Your wallet backup is absolutely essential',
                title: 'Always protect your wallet backup',
                description: 'No one can restore it—not even Trezor Support.',
            },
            step5: {
                callout: 'Select how to restore access to your assets',
                title: 'Wallet backup type',
                moreOptionsButton: 'More options',
                backupOptions: {
                    'shamir-single': {
                        title: 'Single-share Backup',
                        description:
                            'Creates a single share of 20 words that is used to restore access to your assets.',
                        callout: 'Recommended for your Trezor',
                    },
                    'shamir-advanced': {
                        title: 'Multi-share Backup',
                        description:
                            'Creates multiple shares of 20 words that are used to restore access to your assets.',
                        callout: 'For experienced users',
                        calloutActionLabel: 'Learn',
                    },
                    '12-words': {
                        title: '12-word backup',
                        description:
                            'Creates a single list of 12 words that is used to restore access to your assets.',
                    },
                    '24-words': {
                        title: '24-word backup',
                        description:
                            'Creates a single list of 24 words that is used to restore access to your assets.',
                    },
                },
            },
            step6: {
                callout: "Let's start off right",
                title: 'Get set before creating your wallet backup',
                instruction1: 'Get a pen and your wallet backup card',
                instruction2: {
                    single: 'Give yourself about 10 minutes to finish',
                    multiple: 'Give yourself about 10 minutes per share',
                },
                instruction3: "Make sure you're in a safe & private space",
                holdToConfirmButton: 'Hold to start',
            },
        },
        walletCreatedSuccessScreen: {
            successLabel: 'All good!',
        },
        walletBackupRecapScreen: {
            step1: {
                callout: 'Using your wallet backup',
                title: 'Regain access anytime',
                step1: 'If your Trezor is lost, stolen, damaged, or you upgrade to a new one:',
                step2: 'Get a new Trezor',
                step3: 'Enter your wallet backup',
                step4: 'Regain access to your assets',
            },
            step2: {
                callout: 'Securing your wallet backup',
                title: 'Never store your wallet\nbackup anywhere digital',
            },
            step3: {
                callout: 'Storing your wallet backup',
                title: 'Store your wallet backup in a secure, private place',
            },
            step4: {
                callout: 'Protecting your wallet backup',
                title: 'No one can recover your wallet backup—not even Trezor Support',
                holdToConfirmButton: 'Hold to continue',
            },
        },
        recoveryInstructionsScreen: {
            bullet1: {
                title: 'Get your wallet backup',
                description:
                    'Your wallet backup (recovery seed) is one or more lists of words you wrote down when you first set up your previous hardware wallet.',
            },
            bullet2: {
                title: 'Switching to Trezor?',
                description:
                    'A wallet created on an exchange or using different hardware may not have the same security as one created on your Trezor. <link>Learn more</link>',
            },
            callout: 'Recover assets',
            title: 'Get your wallet backup',
            description:
                'Your wallet backup is one or more lists of words you wrote down when you first set up your previous hardware wallet.',
            secondaryButton: "I don't have a wallet backup",
            bottomSheet: {
                title: "I don't have a wallet backup",
                card1: {
                    title: "Can't find your wallet backup?",
                    paragraph1:
                        'Check every place where you might have stored it—drawers, safes, books.',
                    cta: 'Learn more',
                },
                card2: {
                    title: 'Want to access your exchange account?',
                    paragraph1:
                        "You can't directly recover your exchange account on Trezor, but you can always transfer your assets to it.",
                    paragraph2: 'To transfer:',
                    bullets: {
                        '1': 'Set up your Trezor',
                        '2': 'Generate a receive address',
                        '3': 'Use the receive address to transfer funds from the exchange account to your Trezor',
                    },
                    cta: 'Set up my new Trezor',
                },
            },
            walletEntropyInfo: {
                title: 'How Trezor generates your wallet',
                bullet1:
                    "Your wallet's security depends on the initial randomness, known as entropy, used to generate the private keys and wallet backup. The stronger and more unpredictable it is, the harder your wallet is to guess or recreate.",
                bullet2:
                    'Trezor uses multiple independent sources of randomness to guarantee strong entropy, making your private keys unpredictable. You remain protected even if one source is compromised.',
                bullet3:
                    "Weak entropy means attackers can recreate the same 'random' numbers used to create a wallet, letting them calculate private keys and steal funds.",
                bullet4:
                    'If you have any doubts about the security of your backup, create a new wallet with Trezor and transfer your funds over.',
            },
        },
        walletRecoveryRecapScreen: {
            step1: {
                callout: 'Keep your wallet backup safe',
                title: 'Make sure to return your wallet backup to a secure, private place',
            },
            step2: {
                callout: 'Protecting your wallet backup',
                title: 'No one can recover your wallet backup—not even Trezor Support',
            },
        },
        backupFailedModalScreen: {
            title: 'Your wallet backup failed.',
            subtitle: 'You need to wipe your device and create a wallet backup.',
            steps: {
                wipe: 'Wipe your device to continue. This will erase all of its existing data.',
                contact:
                    'If you have assets associated with this device, contact Trezor support now.',
            },
            primaryButton: 'Wipe device',
            secondaryButton: 'Contact Trezor Support',
            alert: {
                title: 'Erase all data?',
                description:
                    'No funds should be linked to this device. Wiping will delete all data. This cannot be undone.',
                primaryButton: 'Wipe device',
                secondaryButton: 'Contact Trezor Support',
            },
        },
        congratulationsScreen: {
            title: "You're all set",
            subtitle: 'Your {deviceName} is set up and ready for use.',
            continueButton: 'Go to Dashboard',
        },
        deviceDisconnectedAlert: {
            title: 'Your Trezor has been disconnected',
            description: 'Connect your Trezor to start again.',
            reconnectButton: 'Reconnect Trezor',
        },
        cancelOnboardingAlert: {
            title: 'Cancel Trezor setup?',
            description: 'Start again at any time.',
            cancelButton: 'Yes, cancel',
            continueButton: 'Continue setup',
        },
    },
    moduleAccountManagement: {
        discoveryFailedBanner: {
            title: 'Account couldn’t be loaded',
            description: 'Failed to load account. Check your connection and try again.',
            retryButton: 'Retry',
        },
        accountsScreen: {
            accountsTitle: 'Accounts',
            networkFilter: {
                applyButton: 'Apply',
                clearButton: 'Clear filter',
                showAllButton: 'Show all',
                accountCount: '{count, plural, one {# account} other {# accounts}}',
                title: 'Filter by network',
                showAccountsOnTitle: 'Show accounts on',
            },
            title: 'My assets',
        },
        accountOverviewScreen: {
            tab: {
                tokens: 'Tokens {count, plural, one { #} =0 {} other { #}}',
                defi: 'DeFi {count, plural, one { #} =0 {} other { #}}',
                hidden: 'Hidden',
                inactive: 'Inactive',
            },
            zeroBalanceSection: {
                title: 'Zero-balance tokens',
            },
            hiddenTokensSection: {
                title: 'Unrecognized tokens',
                warning:
                    'Proceed with caution. This transaction may include hidden or unrecognized tokens.',
                emptyTitle: 'No hidden tokens',
            },
            defiTokensSection: {
                emptyTitle: 'No DeFi tokens',
            },
        },
        tokenSettings: {
            contractAddress: 'Contract address',
            network: 'Network',
            balance: 'Balance',
            hideToken: 'Hide token',
            showToken: 'Show token',
        },
        accountSettingsScreen: {
            coin: 'Network',
            accountType: 'Account type',
            derivationPath: 'Derivation path',
            signAndVerifyButton: 'Sign & verify',
            xpubBottomSheet: {
                xpub: {
                    title: 'Public key (XPUB)',
                    showButton: 'Show public key (XPUB)',
                    confirmOnTrezorButton: 'Confirm on Trezor',
                    copyMessage: 'XPUB copied',
                },
                copyButton: 'Copy',
                viewOnlyWarning: {
                    title: 'Your Trezor isn’t connected',
                    description:
                        'To prevent phishing attacks, verify the public key on your Trezor. Connect it to continue with the verification process.',
                    primaryButton: 'Show unverified public key',
                    secondaryButton: 'Back',
                },
                unverifiedWarning: {
                    title: 'Public key not verified',
                    subtitle:
                        'To prevent phishing attacks, verify the public key on your Trezor once it’s connected.',
                },
            },
            renameForm: {
                title: 'Rename account',
                coinLabel: 'Account label',
            },
            removeAccountAlert: {
                title: 'Remove this asset from Trezor Suite?',
                description:
                    'Your assets remain safe. You can re-import them anytime using your public key (XPUB) or receive address.',
                primaryButton: 'Remove asset',
            },
        },
        accountDetailContentScreen: {
            assetPrice: 'Asset price',
            coinPriceCard: {
                changeIn7d: '7D change',
                coinPrice: '{coinName} price',
            },
            yieldBadge: {
                upToRate: 'Up to {apy}% APY',
                yieldRate: '{apy}% APY',
                promoRate: 'Up to {apy}% Rate',
            },
            assetPriceCard: {
                changeIn7d: '7d',
            },
        },
        accountAssetsScreen: {
            tab: {
                tokens: 'Tokens {count, plural, =0 {} other { #}}',
                defi: 'DeFi {count, plural, =0 {} other { #}}',
                hidden: 'Hidden',
                inactive: 'Inactive',
            },
            zeroBalanceSection: {
                title: 'Zero-balance tokens',
            },
            hiddenTokensSection: {
                title: 'Unrecognized tokens',
                warning:
                    'Proceed with caution. This transaction may include hidden or unrecognized tokens.',
                emptyTitle: 'No hidden tokens',
            },
            defiTokensSection: {
                emptyTitle: 'No DeFi tokens',
            },
        },
    },
    moduleAccounts: {
        accountNotFound: 'Account {accountKey} not found.',
        tokens: {
            errorMessage: 'Token not found.',
        },
        accountDetail: {
            stablecoinYield: {
                defiYieldInfoText:
                    'This token represents your position in the vault. It grows in value as yield accrues.',
                vault: 'Vault',
                deposited: 'Deposited',
                depositMore: 'Deposit more',
                deposit: 'Deposit',
                withdraw: 'Withdraw',
                managePosition: 'Manage position',
                firmwareUpdateAlert: {
                    title: 'Firmware update required',
                    description: 'Update firmware on the device {name} to use {featureName}.',
                    primaryButtonTitle: 'Update',
                    secondaryButtonTitle: 'Not now',
                },
                apyBreakdown: {
                    autoCompounded: 'Automatically added and compounded.',
                    manualCompound:
                        'Bonus rewards are offered for a limited time and claimed separately in the Earn tab.',
                    footerApy: 'APY may change over time.',
                    footerApyApr: 'APY and APR rates can change over time.',
                    footer: 'APY may change over time.',
                    apyLabel: '{apy} APY',
                },
                infoText: 'This token represents your deposit and all rewards in stablecoin yield.',
                apy: 'Annual Percentage Yield',
            },
        },
        emptyState: {
            noAccountsTitle: 'No accounts',
            noAccountsSubtitle: 'Connect your Trezor or sync networks to view and track accounts.',
            addSubtitle: 'Start adding networks you want to use.',
            noAccountsReceiveSubtitle:
                'Connect your Trezor or sync networks to receive to your accounts.',
            searchTitle: 'No results found',
            searchAgain: 'Search again',
            title: 'No assets',
            subtitle: 'Connect your Trezor or sync networks to view and track assets.',
            receiveSubtitle: 'Connect your Trezor or sync networks to view and receive assets.',
        },
        viewOnlyAddAccountAlert: {
            title: 'Connect & unlock your Trezor to add new assets',
            description: 'You can’t add new assets while your Trezor is disconnected.',
        },
        tronResources: {
            bandwidth: {
                label: 'Bandwidth',
                description:
                    'Used for all transactions like sending TRX. If you lack enough bandwidth, TRX is burned as a fee. Refills automatically over time (up to 24 hours).',
            },
            energy: {
                label: 'Energy',
                description:
                    'Used for smart contract actions like sending tokens. If depleted, TRX is burned as a fee. You get Energy by freezing TRX, and it refills automatically over time (up to 24 hours).',
            },
        },
        accountSettingsBip329: {
            title: 'Transaction labels',
            description:
                'Import or export transaction labels for this account. These are compatible with other wallet applications that support the BIP-329 format.',
            importButton: 'Import',
            exportButton: 'Export',
            export: {
                exportSuccessfulToast: 'Labels exported successfully',
                exportFailedToast: 'Labels export failed',
                fileSavingNotSupported: 'File saving not supported on this platform.',
            },
            import: {
                importSuccessfulToast: 'Labels imported successfully',
                importFailedToast: 'Labels import failed',
                invalidFileToast: 'The selected file is not a valid BIP-329 label file.',
            },
        },
        accountSettingsExportBip329Button: {
            title: 'Export labels',
            button: 'Export',
            description:
                'Export transaction labels for this account. Compatible with other wallet applications that support the BIP-329 format.',
            exportSuccessfulToast: 'Labels exported successfully',
            exportFailedToast: 'Labels export failed',
            fileSavingNotSupported: 'File saving isn’t supported on mobile devices.',
        },
    },
    transactions: {
        title: 'Transactions',
        receive: 'Receive',
        send: 'Send',
        more: 'Load more',
        loadOlder: 'Load older transactions',
        historyCoveredSince: 'Showing transactions since {date}',
        loadFailed: 'Couldn’t load transactions. Try again.',
        status: {
            pending: 'Pending',
            confirmed: 'Confirmed',
        },
        phishing: {
            badge: 'Caution!',
            warning:
                'This transaction appears to be suspicious and may be a scam.  <blogLink>Learn more</blogLink>',
            warningFakeToken: 'This transaction may include hidden or unrecognized tokens.',
            warningUnknownTx: "This transaction couldn't be fully verified.",
            warningDustAmount:
                'This transaction contains dust amounts, which can be used in scams.',
            warningZeroAmount: 'This transaction has a zero amount and may be suspicious.',
            warningTrc10Transfer: 'This transaction is a TRC10 transfer and may be suspicious.',
            markedAsRecognized: 'You’ve confirmed this transaction is safe.',
            hideTransaction: 'Mark as suspicious',
            unhideTransaction: 'Mark as safe',
            warningUnsolicitedAssetOffer:
                "Someone offered you this balance, but you haven't received it yet. Claiming it requires a reserve.",
        },
        emptyState: {
            title: 'No transactions',
            subtitle: 'Get started by receiving assets.',
            recentWindowTitle: 'No recent transactions',
            recentWindowSubtitle:
                'Only recent history is loaded by default. Use the button below to load older transactions.',
            button: 'Receive',
        },
        detail: {
            header: '<transactionType></transactionType> transaction',
            unstakeHeader: 'Unstake {amount}',
            exploreButton: 'Show in blockchain explorer',
            feeLabel: 'Fee',
            dateLabel: 'Date',
            transactionOverviewTitle: 'Transaction overview',
            transaction: 'Transaction',
            coinsIncluded: '{count} {count, plural, one {coin} other {coins}} included',
            tokensIncluded: '{count} {count, plural, one {token} other {tokens}} included',
            showMoreButton: 'and {amount} more',
            stellarTrustlineAdded: 'Established trustline to {assetCode}',
            stellarTrustlineRemoved: 'Removed trustline to {assetCode}',
            sheet: {
                parameters: 'Parameters',
                values: 'Compare values',
                inputs: 'Inputs & outputs',
            },
            cancelTransaction: {
                button: 'Cancel transaction',
                sheetTitle: 'Cancel transaction',
                notice: 'A replacement transaction with no value and a higher fee will be sent to your own address, overriding the original transaction.',
                originalFeeLabel: 'Original fee',
                newFeeLabel: 'New fee',
                confirmButton: 'Cancel transaction',
                confirmOnDevice:
                    'Follow the instructions on your Trezor to confirm the cancellation.',
                successToast: 'Transaction cancellation sent',
                errorToast: 'Transaction cancellation failed: {error}',
                errorToastGeneric: 'Transaction cancellation failed. Please try again.',
                composeErrorMessage: 'Unable to prepare the cancellation transaction.',
            },
        },
        name: {
            received: 'Received',
            receiving: 'Receiving',
            sent: 'Sent',
            sending: 'Sending',
            pending: 'Pending',
            contract: 'Contract',
            self: 'Self',
            joint: 'Joined',
            failed: 'Failed',
            unknown: 'Unknown',
            withdrawal: 'Rewards withdrawal',
            stakeDelegation: 'Stake delegation',
            stakeRegistration: 'Stake address registered',
            stakeDeregistration: 'Stake address unregistered',
            stellarTrustlineAdded: 'Established trustline',
            stellarTrustlineRemoved: 'Removed trustline',
            stake: 'Stake',
            staking: 'Staking',
            unstake: 'Unstake',
            unstaking: 'Unstaking',
            claim: 'Claim',
            claiming: 'Claiming',
            changeDelegate: 'Change delegate',
            changingDelegate: 'Changing delegate',
            wrap: 'Wrap {nativeSymbol} into {wrappedAmount}',
            unwrap: 'Unwrap {wrappedAmount} into {nativeSymbol}',
            tron: {
                createAccount: 'Create Account',
                updateAccount: 'Update Account',
                deploySmartContract: 'Deploy Smart Contract',
                voteWitness: 'Vote Witness',
                votedVotes: 'Voted with {votes} {votes, plural, one {vote} other {votes}}',
                freezeBalance: 'Freeze Balance',
                unfreezeBalance: 'Unfreeze Balance',
                withdrawBalance: 'Withdraw Balance',
                claimRewards: 'Claim Rewards',
                delegateResource: 'Delegate Resource',
                undelegateResource: 'Undelegate Resource',
            },
            stellarAccountMerge: 'Merged account',
            stellarClaimableBalanceClaimed: 'Claimed balance',
            stellarClaimableBalanceCreated: 'Offered balance to claim',
            stellarClaimableBalanceOffered: 'Balance offered to claim',
            stellarDataEntry: 'Updated account data',
            stellarFootprint: 'Extended contract data rent',
            stellarLiquidityPool: 'Liquidity pool operation',
            stellarOffer: 'Managed an offer',
            stellarSequenceBumped: 'Bumped account sequence',
            stellarTrustlineUpdated: 'Updated trustline',
            stellarSetOptions: 'Changed account settings',
            stellarSponsorship: 'Changed reserve sponsorship',
            stellarTrustlineFlags: 'Changed trustline authorization',
        },
        TransactionDetailScreen: {
            sheetSubtitle: 'Transaction #{transactionId}',
            inputsSheet: {
                inputs: 'Inputs {inputsCount}',
                outputs: 'Outputs {outputsCount}',
                internalTransfers: 'Internal transfers',
                tokenTransfers: 'Token transfers',
            },
            valuesSheet: {
                today: 'Today {percentageDifference}',
                transaction: 'Transaction',
                input: 'Input',
                fee: 'Output',
                total: 'Total',
            },
            parametersSheet: {
                confirmations: 'Confirmations',
                tronNote: 'Note',
                feeRate: 'Fee rate',
                rbf: 'RBF',
                lockTime: 'Lock time',
                broadcast: 'Broadcast',
                transactionId: 'Transaction ID',
                transactionIdCopied: 'Transaction ID copied',
                memo: 'Memo',
                memoCopied: 'Memo copied',
                ethereum: {
                    gasLimit: 'Gas limit',
                    gasUsed: 'Gas used',
                    gasPrice: 'Gas price',
                    nonce: 'Nonce',
                },
                values: {
                    enabled: 'Enabled',
                    disabled: 'Disabled',
                },
            },
            addressesSheet: {
                from: 'From {count}',
                to: 'To {count}',
                changeAddresses: 'Change {count,plural, one {address} other {addresses}}',
            },
        },
    },
    moduleAssets: {
        assetDetailScreen: {
            priceSection: {
                title: 'Market price',
            },
            settings: {
                openButtonAccessibilityLabel: 'Asset settings',
                network: 'Network',
                accounts: 'Accounts',
                policyId: 'Policy ID',
                viewInExplorer: 'View in explorer',
                tokenHidden: 'Token hidden',
                tokenShown: 'Token shown',
                copyAddressWarningAlert: {
                    title: 'This isn’t your receive address.',
                    description: {
                        contract: 'Never send funds to a contract address.',
                        fingerprint: 'Never send funds to a fingerprint address.',
                        policyId: 'Never send funds to a policy ID address.',
                    },
                    doNotShowAgain: 'Don’t show again',
                    confirmButton: 'I understand, copy',
                },
                showUnrecognizedTokenAlert: {
                    title: 'Show {asset}?',
                    description:
                        'This token looks suspicious and may be a scam. If you unhide it, it will appear in your asset list again.',
                },
            },
            balanceSection: {
                balanceTitle: 'Balance',
                allAccountsButton: 'All accounts ({count})',
                title: 'Your balance',
            },
            accountsSheet: {
                subtitle: '{assetName} on {networkName}',
            },
            earnSection: {
                title: 'Earn',
                viewAll: 'View all',
                available: 'Available',
                unstaked: 'Unstaked',
                staked: 'Staked',
                unstaking: 'Unstaking',
                staking: 'Staking',
                banner: {
                    title: 'Earn available',
                    description: 'Earn up to {apy}% on your {symbol}.',
                },
            },
            stakingBanner: {
                title: 'Earn ~{apy}% APY by staking your {symbol}',
                titleApr: 'Earn ~{apr}% APR by staking your {symbol}',
                descriptionWithRewards:
                    'Stake your balance and earn ~{potentialRewards} {symbol} yearly at the current APY.',
                descriptionWithRewardsApr:
                    'Stake your balance and earn ~{potentialRewards} {symbol} yearly at the current APR.',
                description: 'Make your {symbol} work for you. Start staking to earn rewards.',
            },
            yieldBanner: {
                description: 'Deposit your {symbol} in a yield vault and earn rewards on it.',
            },
            discoveryFailedBanner: {
                title: 'Some accounts couldn’t be loaded',
                description: 'Failed to load some accounts. Check your connection and try again.',
            },
            hiddenBanner: {
                suspiciousTitle: 'Flagged as suspicious',
                suspiciousDescription:
                    'You received this token without requesting it. It may be a phishing attempt. Do not interact with its website.',
                hiddenTitle: 'Hidden by you',
                hiddenDescription:
                    '{asset} does not appear in your asset list, but it still works normally.',
            },
            headerTitle: 'Asset details',
        },
        hiddenTokensScreen: {
            title: 'Hidden tokens',
            hiddenByUserSection: 'Hidden tokens',
        },
    },
    device: {
        title: {
            continueOnTrezor: 'Continue\non your Trezor',
        },
        continueOnTrezor: {
            headerTitle: 'Continue on your Trezor',
            title: 'Confirm the action on Trezor.',
            subtitle: 'Follow the on-screen instructions.',
        },
    },
    deviceManager: {
        deviceButtons: {
            deviceSettings: 'Device settings',
            addHiddenWallet: 'Open passphrase',
            devices: 'Change',
        },
        connectButton: 'Connect Trezor',
        status: {
            portfolioTracker: 'Track your assets without connecting your Trezor',
            connected: 'Connected',
            disconnected: 'Disconnected',
            bootloader: 'Bootloader mode',
        },
        defaultHeader: 'Hi there!',
        portfolioTrackerHeader: 'Portfolio Tracker',
        wallet: {
            standard: 'Standard wallet',
            defaultPassphrase: 'Passphrase wallet #{index}',
        },
    },
    qrCode: {
        scanner: 'QR code scanner',
        addressCopied: 'Address copied',
        copyButton: 'Copy',
        shareButton: 'Share',
        qrCodeHint: 'Scan the QR code with your camera.',
        pickImageButton: 'Upload from gallery',
        pickImageError: 'QR code not found in the image.',
        cautionWarning: {
            title: 'Handle your public key (XPUB) with caution',
            subtitle:
                'Sharing your public key (XPUB) with a third party gives them the ability to view your transaction history.',
        },
        deniedWarning: {
            title: 'Camera access denied.',
            description: 'Enable camera access in your device settings.',
            grantPermissionButton: 'Grant permission',
        },
    },
    graph: {
        retrievingData: 'Loading graph...',
        errorMessage: 'There are some problems loading the graph: ',
        priceHistoryError: "Price history couldn't be loaded.",
        priceHistoryEmpty: 'No price history for this period.',
        tryAgain: 'Try again',
        retrievengTakesLongerThanExpected:
            'Your balances are taking longer to load. \n Check your internet connection.',
        timeSwitch: {
            day: '1D',
            week: '1W',
            month: '1M',
            sixMonths: '6M',
            year: '1Y',
            all: 'ALL',
        },
    },
    modulePassphrase: {
        title: 'Passphrase',
        subtitle:
            'Entering a <bold>passphrase opens a distinct wallet</bold> secured by that specific phrase.',
        featureAuthorizationError: "The passphrase you've entered is incorrect.",
        alertCard: {
            paragraphWarning1:
                "It's essential to understand how a passphrase works before using it.",
            paragraphWarning2:
                'Store your passphrase separately from your wallet backup and Trezor device.',
            paragraphWarning3: 'No one can recover it, not even Trezor Support.',
            button: 'How a passphrase works',
        },
        form: {
            createWalletInputLabel: 'Enter passphrase',
            verifyPassphraseInputLabel: 'Re-enter your passphrase',
            enterWallet: 'Enter passphrase',
        },
        enterPassphraseOnTrezor: {
            button: 'Enter passphrase on Trezor',
            title: 'Continue on Trezor',
            subtitle: 'Enter your passphrase on your Trezor',
        },
        noPassphrase: {
            button: 'No passphrase',
        },
        loading: {
            title: 'Checking passphrase wallet for balances & transactions...',
            subtitle: 'This may take up to a minute.',
        },
        confirmOnDevice: {
            title: 'Confirm passphrase\non your Trezor',
            description: "Go to your device and confirm the passphrase you've entered.",
            warningSheet: {
                title: 'Cancel opening this Passphrase wallet?',
                primaryButton: 'Cancel',
                secondaryButton: 'Continue opening',
            },
        },
        emptyPassphraseWallet: {
            title: 'This passphrase wallet is empty',
            confirmCard: {
                description:
                    "This wallet is empty and hasn't been used before. Do you want to open it?",
                button: 'Yes, open',
            },
            expectingPassphraseWallet: {
                title: 'Expecting a passphrase wallet with funds?',
                description: 'There may be a typo. Please re-enter your passphrase.',
                button: 'Try again',
            },
            confirmEmptyWalletSheet: {
                title: 'Passphrase best practices',
                list: {
                    backup: 'Write it down on paper and keep it offline (no photos or digital copies).',
                    store: 'Store it in a secure location, separate from both your wallet backup and Trezor device.',
                    neverShare: 'Never share it with anyone, not even Trezor Support.',
                },
                alertTitle: 'No one can recover your passphrase, not even Trezor Support',
            },
            verifyEmptyWallet: {
                title: 'Confirm empty passphrase wallet',
                description: 'Re-enter your passphrase to open this wallet.',
                alertTitle:
                    "<bold>Make an offline backup of your passphrase. It can't be recovered</bold>, not even by Trezor support.",
                passphraseMismatchAlert: {
                    title: 'Passphrase mismatch',
                    description: 'Try again and re-enter your passphrase.',
                    primaryButton: 'Try Again',
                    secondaryButton: 'Cancel',
                },
            },
        },
        passphraseMismatch: {
            title: 'Passphrase duplicate',
            subtitle: 'This passphrase wallet is already open.',
            button: 'Proceed to passphrase wallet',
        },
        passphraseFeatureUnlock: {
            title: 'Enter passphrase to continue',
        },
    },
    moduleSend: {
        accountsList: {
            title: 'Send',
        },
        defi: {
            banner: {
                title: '{token} represents your position in a vault.',
                description:
                    'If you transfer this token elsewhere, you will move your entire position and stop future rewards.',
            },
        },
        outputs: {
            title: '{assetName} Send',
            correctNetworkMessage:
                "Make sure that you're sending to an address\non {networkName} network. <link>Learn more</link>",
            tokenOfNetworkSheet: {
                title: "You're about to send {tokenSymbol} that runs on {networkName} network.",
                body: {
                    self: {
                        subtitle: 'Sending to yourself?',
                        text: 'Make sure your exchange or wallet supports this token on {networkName} network.',
                    },
                    outside: {
                        subtitle: 'Sending to someone else?',
                        text: 'Confirm they can accept this token on the {networkName} network.',
                    },
                },
                warning: 'Sending to the wrong network may result in the loss of funds.',
            },
            recipients: {
                title: 'Recipient & amount',
                addressLabel: 'Recipient address',
                addressOrEnsLabel: 'Recipient address or ENS',
                ens: {
                    resolving: 'Resolving name…',
                    walletAddress: 'Wallet address: {address}',
                    primaryName: 'Wallet: {name}',
                },
                autocorrect: {
                    convertedToLowercase: 'The address has been converted to lowercase.',
                    addedBitcoincashPrefix:
                        'The address has been updated with the bitcoincash: prefix.',
                },
                checksum: {
                    label: "We've adjusted the casing of your address to match the checksum format. <link>Learn more</link>",
                    alert: {
                        title: 'This address needs to be converted to checksum format.',
                        body: 'This will adjust the casing of your address to match the checksum format and allow us to properly validate your address. <link>Learn more</link>',
                        primaryButton: 'Convert',
                    },
                },
                solAssociatedAccountAddress: {
                    label: "You're sending funds to an associated account, such as a token or staking account. <link>Learn more</link>",
                    alert: {
                        title: 'Unable to verify address history. Check that the address is correct.',
                    },
                },
                addressQrLabel: 'Scan recipient address',
                qrNetworkMismatch:
                    'This QR code is for {qrNetwork}, but your account is on {accountNetwork}. Please switch to the correct network.',
                amountLabel: 'Amount to be sent',
                maxButton: 'Send max',
                destinationTag: {
                    label: 'Memo/Destination tag',
                    warning:
                        "Exchanges use this to identify your account. Get your memo/destination tag from your {network} account. Make sure you really don't need it.",
                    info: 'Online exchanges require this to identify your account. Get your memo/destination tag from your exchange.',
                    linkText: "<link>What's this?</link>",
                },
                smartContract: {
                    alert: {
                        title: 'This is a smart contract address.',
                        description:
                            'Accidentally sending to a smart contract address may result in the loss of funds.',
                        primaryButton: 'I understand',
                    },
                },
                solana: {
                    memo: {
                        label: 'Memo',
                        addButton: 'Add memo',
                        inputPlaceholder: 'Enter your memo',
                        saveButton: 'Save',
                        removeButton: 'Remove',
                    },
                },
                stellar: {
                    missingTrustline:
                        'The recipient has not added {symbol}. The receiving account must add this asset before it can receive it.',
                },
                cardano: {
                    tokenSendMinAdaAmount: {
                        title: 'Minimum {networkDisplaySymbol}',
                        description:
                            'Transactions with tokens need a minimum of {networkDisplaySymbol}, based on how many token types they include.',
                        notEnough: 'Not enough {networkDisplaySymbol} for this transaction.',
                    },
                },
            },
        },
        tron: {
            note: {
                label: 'Note',
                addButton: 'Add note',
                inputPlaceholder: 'Enter your note',
                saveButton: 'Save',
                removeButton: 'Remove',
                info: 'Adds 1 {networkDisplaySymbol} to the network fee.',
            },
            accountActivationFee: 'Activation fee',
            accountActivationFeeTitle: 'Activation fee',
            accountActivationFeeDescription:
                'New {networkName} accounts require a one-time 1 {networkDisplaySymbol} network fee to activate.',
        },
        fees: {
            unavailable: 'Network fee information is unavailable.',
            recipient: {
                singular: 'Recipient',
            },
            tron: {
                energyCount: '{count} energy',
                bandwidthCount: '{count} bandwidth',
            },
            custom: {
                bottomSheet: {
                    total: 'Total fee',
                },
            },
            error: 'Insufficient balance for this fee.',
            submitButton: 'Review and sign',
        },
        coinControl: {
            cta: 'Coin control',
            title: 'Coin control',
            search: {
                placeholder: 'Search for address or transaction ID',
                noCoins: 'No coins',
                message: 'Check the spelling or try again',
            },
            notEnoughCoins: 'Select additional coins to match amount or turn off coin control',
            utxos: {
                selected: 'Selected',
                remaining: 'Remaining to select',
                showDetails: 'Show details',
            },
            disable: {
                title: 'Turn off Coin Control?',
                description:
                    'Trezor Suite will automatically select coins that match the amount you want to send.',
                primaryButton: 'Turn off',
                secondaryButton: 'Cancel',
            },
        },
        review: {
            deviceDisconnectedAlert: {
                title: 'Trezor disconnected',
                description: 'Reconnect your Trezor to continue.',
                primaryButton: 'Reconnect Trezor',
            },
            destinationTagTitle: 'Confirm the XRP destination tag on your Trezor',
            address: {
                title: 'Verify the address',
                step1: 'Go to the app or website where you originally got the address.',
                step2: "Compare the original address with what's on your Trezor.",
                step3: 'If they match exactly, confirm on your Trezor.',
                ensSendingTo: 'Sending to {ensName}',
                ensWalletAddress: 'Wallet address: {address}',
                originBottomSheet: {
                    title: "What's the place of origin?",
                    subtitle: 'Think how you initially retrieved the address.',
                    exchange: {
                        header: 'Online exchange',
                        body: 'The original address can be found in the “receive” or “deposit” section of your online exchange.',
                    },
                    person: {
                        header: 'Person or a friend',
                        body: 'If someone sent it to you, it was probably shared via a messaging app.',
                    },
                },
                compareBottomSheet: {
                    why: {
                        header: 'Why compare?',
                        body: 'Checking your Trezor against the original address is the only truly secure way of checking for mistakes or hacks.',
                    },
                    how: {
                        header: 'How to compare?',
                        body: 'Always check both addresses against each other. Character for character, end to end.',
                    },
                },
            },
            outputs: {
                title: 'Confirm on Trezor',
                submitButton: 'Send transaction',
                errorAlert: {
                    secondaryButtonTitle: "I'll do it later",
                    generic: {
                        title: 'Transaction failed',
                        description: 'Something went wrong. Try again.',
                    },
                    solana: {
                        title: 'Transaction failed due to timeout',
                        description: 'Send the transaction within 1 minute of signing.',
                    },
                },
            },
        },
    },
    moduleAuthenticityChecks: {
        deviceCompromised: {
            title: 'Your device may be compromised',
            subtitle: {
                fwRevision: "Your Trezor's firmware authenticity check failed.",
                deviceAuthenticity: 'Device authentication check failed.',
                deviceId: 'The security check (ID validity check) failed.',
                invariability: 'Your Trezor model or color appears to have been manipulated.',
                entropy: 'Security check (entropy verification) failed.',
            },
            steps: {
                disconnectDevice: 'Disconnect your device from your phone.',
                avoidUsingDevice: 'Do not use this device or send funds to it.',
                contactSupport: 'Continue to Trezor Support and use the Chat option.',
            },
            buttonContactSupport: 'Contact Trezor Support',
        },
    },
    earn: {
        staking: 'Staking',
        defiYield: 'DeFi Yield',
        poweredBy: 'Powered by',
        max: 'Max',
        feeEstimationFailed:
            "The network fee couldn't be estimated, so the transaction can't be prepared. Try again later.",
        stakingOperatedByProviders: 'Staking is operated by independent providers',
        portfolioTracker: {
            alert: {
                title: 'Staking is disabled in the portfolio tracker',
                description: 'Connect your device for full functionality or use our desktop app.',
                copyLabel: 'Tap to copy',
            },
        },
        instantStakeBanner: {
            stakedTitle: '{amount} {displaySymbol} staked instantly',
            unstakedTitle: '{amount} {displaySymbol} unstaked instantly',
            claimedTitle: '{amount} {displaySymbol} claimed',
        },
        promoStakeBanner: {
            title: 'Earn up to {apy}% APY on your {symbol}',
            eth: {
                title: 'Earn up to {apy}% on your ETH',
                description: 'Stake {symbol} for network rewards, or deposit it in a yield vault.',
            },
            sol: {
                title: 'Earn ~{apy}% APY by staking your SOL',
                description: 'Put your {symbol} to work. Stake now to earn rewards.',
            },
            exploreButton: 'Explore',
        },
        stakingDetailScreen: {
            title: 'Staking',
        },
        stakingManagementScreen: {
            yourStake: 'Your stake',
            stakedLabel: 'Staked',
            totalRewardsLabel: 'Total rewards',
            autoRestakedBadge: 'Restaked',
            nextRewardLabel: 'Next reward payout in ~{value, plural, one {# day} other {# days}}',
            rewardsFrequencyLabel: 'Rewards every ~{value, plural, one {# day} other {# days}}',
            cardanoDesktopOnlyBanner:
                'Staking {symbol} can only be managed in Trezor Suite on desktop.',
            cardanoAutoStakedBadge: 'Auto-staked',
            cardanoLearnMoreLink: 'Learn more',
            cardanoNotEarningBanner: {
                title: 'Your Cardano is no longer earning rewards',
                description:
                    'Use Trezor Suite on desktop to switch your provider and start earning again.',
                button: 'Learn more',
            },
            cardanoDelegatedOutsideBanner: {
                title: 'Delegated outside Trezor Suite',
                description:
                    "Your full balance is delegated to a pool that isn't managed in Trezor Suite.",
            },
            cardanoAutoStakedModal: {
                title: 'Your whole balance earns rewards',
                delegationDescription:
                    'On Cardano you delegate your entire balance, not a set amount. Everything in this account earns rewards automatically, including {symbol} you receive later.',
                accessibilityDescription:
                    'Nothing gets locked. You can send or spend at any time and your stake adjusts automatically.',
                learnMoreButton: 'Learn more',
            },
            unstakeButton: 'Unstake',
            stakeButton: 'Stake',
            stakeMoreButton: 'Stake more',
            stakingHistory: 'Staking transactions',
            pendingActions: 'Pending actions',
            instantUnstakeBanner: {
                title: '{amount} {symbol} unstaked instantly',
                descriptionWithDays:
                    "You've received {amount} {symbol} instantly. The remainder is paid out within {days, plural, one {# day} other {# days}}.",
                descriptionWithoutDays: "You've received {amount} {symbol} instantly.",
            },
            outsideStakingBanner: {
                title: "You're staking outside of Trezor Suite.",
                description: '{amount} {symbol} (≈ {fiat}) is currently staked elsewhere.',
            },
            solRewardsWarning:
                'Your latest reward is already recorded on-chain, but it may take some time to appear in Rewards history.',
            rewardsList: {
                title: 'Rewards history',
                itemLabel: 'Reward',
                epoch: 'Epoch number {epoch}',
                empty: {
                    title: 'No rewards',
                    description:
                        'Your rewards will appear within {days, plural, one {# day} other {# days}}.',
                },
            },
            claim: {
                readyToClaim: '{amount} unstaked and ready to claim',
                claimButton: 'Claim',
            },
            unstakingItem: {
                label: 'Unstaking (~{days, plural, one {# day} other {# days}})',
                labelWithoutDays: 'Unstaking',
                modalTitle: 'Unstaking',
            },
            pendingStakesItem: {
                label: 'Pending stake',
                modalTitle: 'Pending stake',
            },
            pendingItemModal: {
                gotIt: 'Got it',
                stepTransactionConfirmed: 'Transaction confirmed',
                stepEntryPeriod: 'Staking activation (~{days, plural, one {# day} other {# days}})',
                stepEntryPeriodWithoutDays: 'Staking activation',
                stepStakedReceivingRewards: 'Staked & earning rewards',
                stepWithdrawalPeriod:
                    'Staking deactivation (~{days, plural, one {# day} other {# days}})',
                stepWithdrawalPeriodWithoutDays: 'Staking deactivation',
                stepReadyToClaim: 'Ready to claim',
                sol: {
                    stepWarmUpPeriod:
                        'Staking activation (~{days, plural, one {# day} other {# days}})',
                    stepWarmUpPeriodWithoutDays: 'Staking activation',
                    stepStakedReceivingRewards: 'Staked & earning rewards',
                    stepCoolDownPeriod:
                        'Staking deactivation (~{days, plural, one {# day} other {# days}})',
                    stepCoolDownPeriodWithoutDays: 'Staking deactivation',
                    stepUnstakedReadyToClaim: 'Unstaked and ready to claim',
                },
            },
            solRewardsFrequencyLabel: 'Rewards every ~{value, plural, one {# day} other {# days}}',
        },
        noBalance: {
            staking: {
                title: 'Get {displaySymbol} to start staking',
                subtitle:
                    'You need at least {minAmount} {displaySymbol} plus network fees in your account. When it arrives, you can start staking immediately.',
                subtitleWithoutMinimum:
                    'Receive {displaySymbol} in this account. Once it arrives, you can stake right away.',
            },
            yield: {
                title: 'Get {tokenSymbol} to start earning',
                subtitle:
                    'No {tokenSymbol} in this account yet. Buy, swap, or receive to deposit here.',
            },
            earningApy: 'Earning ~{apy}% APY',
            buyButton: 'Buy {displaySymbol}',
            receiveButton: 'Receive {displaySymbol}',
            swapButton: 'Swap',
            receiveShortButton: 'Receive',
        },
        wrappedNativeToken: {
            maxButton: 'Max',
            featureName: 'wrapping and unwrapping',
            firmwareOutdated:
                'Update the firmware on your Trezor to continue with this transaction.',
        },
        wrapNativeToken: {
            entryButton: 'Wrap',
            title: 'Wrap {nativeSymbol} to {wrappedSymbol}',
            amountToWrap: 'Amount to wrap',
            reserveRecommendation:
                'We recommend leaving {amount} {nativeSymbol} so you can pay future network fees.',
            reserveKept: 'We left {amount} {nativeSymbol} so you can pay future network fees.',
            insufficientFeeReserve:
                'You need at least {amount} {nativeSymbol} to cover the network fees.',
            submitButton: 'Wrap',
            closeButton: 'Close',
            pendingTransactionTitle: 'Wrapping in progress',
            review: {
                title: 'Confirm wrap',
                submitButton: 'Wrap now',
            },
            complete: {
                title: 'Wrapping complete',
                subtitle: '{nativeSymbol} was wrapped and {wrappedSymbol} is now in your account.',
                failedTitle: 'Wrap transaction failed',
                failedSubtitle: 'Transaction not confirmed. Check account history and try again.',
            },
            errors: {
                deviceNotConnected: 'Connect your Trezor to continue.',
            },
        },
        unwrapNativeToken: {
            entryButton: 'Unwrap',
            title: 'Unwrap {wrappedSymbol} to {nativeSymbol}',
            amountToUnwrap: 'Amount to unwrap',
            submitButton: 'Unwrap',
            closeButton: 'Close',
            pendingTransactionTitle: 'Unwrapping in progress',
            review: {
                title: 'Confirm unwrap',
                submitButton: 'Unwrap now',
            },
            complete: {
                title: 'Unwrapping complete',
                subtitle:
                    '{wrappedSymbol} was unwrapped and {nativeSymbol} is now in your account.',
                failedTitle: 'Unwrap transaction failed',
                failedSubtitle: 'Transaction not confirmed. Check account history and try again.',
            },
            errors: {
                deviceNotConnected: 'Connect your Trezor to continue.',
            },
        },
        earnConsentsScreen: {
            maintained: 'Staking infrastructure is maintained by Everstake.',
            acknowledge: 'I acknowledge and consent to stake with Everstake.',
            title: 'Before you continue',
            delegatingCard: {
                eth: {
                    benefits:
                        "Stake your {displaySymbol} to receive rewards and help enhance the network's security and stability.",
                    firstItem:
                        'Your private keys stay on your Trezor device. Only you can initiate staking and unstaking, and Everstake never has access to your private keys.',
                    secondItem:
                        "Staked {displaySymbol} is held in Everstake's smart contracts and is subject to smart contract and operational risks that are not covered by your Trezor device's security protections.",
                },
                sol: {
                    firstItem:
                        "Stake your {displaySymbol} to receive rewards and help enhance the network's security and stability.",
                    secondItem:
                        'With Trezor Suite, easily and securely delegate your {displaySymbol} voting rights to the Everstake validator node. Earn rewards, rely on a trusted validator, and retain full ownership of your assets.',
                },
                firstItem:
                    'Everstake maintains and protects your staked {displaySymbol} with their smart contracts, infrastructure, and technology.',
                secondItem:
                    "When you stake, the responsibility for your funds' security transitions from your Trezor device to Everstake.",
                title: 'Delegate to Everstake',
            },
            entryPeriodCard: {
                title: 'Confirm activation period',
                firstItem: 'Staking activation currently takes up to {entryPeriodInDays} days.',
                secondItem: "You can't cancel your stake during this period.",
            },
        },
        earnTransactionDataReviewScreen: {
            title: 'Confirm on Trezor',
            pendingTitle: 'Confirming stake…',
            amountLabel: 'Staking amount',
            completeTitle: 'Staking complete',
            completeAmountLabel: 'Staked',
            completeDescription:
                'You will earn rewards after the {days, plural, one {# day} other {# days}} warm-up period',
            viewTransactionButton: 'Stake now',
            pushTransactionFailedAlert: {
                title: 'Transaction failed',
                description: 'Failed to complete your staking transaction. Try again.',
                primaryButton: 'Go to Dashboard',
            },
            pendingTransactionConflictAlert: {
                title: 'Pending transaction detected',
                description:
                    'A staking transaction is already pending for this account. Wait for it to confirm before staking again.',
                primaryButton: 'Go to Dashboard',
            },
            signTransactionFailedAlert: {
                title: 'Transaction was not signed',
                description: 'Your account balance may have changed. Review and try again.',
                primaryButton: 'Try again',
            },
            successMessage: 'You’re all set',
        },
        unstakeTransactionDataReviewScreen: {
            title: 'Confirm on Trezor',
            pendingTitle: 'Confirming unstake…',
            amountLabel: 'Unstaking amount',
            completeTitle: 'Unstaking complete',
            completeAmountLabel: 'Unstaked',
            viewTransactionButton: 'Unstake now',
            followDeviceInstructions: "Follow the instructions on your Trezor's screen.",
            pushTransactionFailedAlert: {
                title: 'Transaction failed',
                description: 'Failed to complete your unstaking transaction. Try again.',
                primaryButton: 'Go to Dashboard',
            },
            pendingTransactionConflictAlert: {
                title: 'Pending transaction detected',
                description:
                    'An unstaking transaction is already pending for this account. Wait for it to confirm before unstaking again.',
                primaryButton: 'Go to Dashboard',
            },
            signTransactionFailedAlert: {
                title: 'Transaction was not signed',
                description: 'Your account balance may have changed. Review and try again.',
                primaryButton: 'Try again',
            },
            successMessage: "You're all set",
        },
        earnUnstakeOutputItem: {
            title: 'Unstake',
            description: 'Unstake {displaySymbol} from stake account?',
            descriptionEverstake: 'Unstake {displaySymbol} from Everstake?',
        },
        earnStakeOutputItem: {
            title: 'Stake',
            description: 'Stake {displaySymbol} on Everstake?',
        },
        earnSummaryOutputItem: {
            title: 'Total including fee',
        },
        claimOutputItem: {
            title: 'Claim',
            description: 'Claim {displaySymbol} from account?',
            descriptionEverstake: 'Claim {displaySymbol} from Everstake?',
        },
        earnFormScreen: {
            title: '{assetName} staking',
            unstakeTitle: 'Unstake {displaySymbol}',
            staked: 'Staked balance',
            unstakingTimeline: 'Unstaking timeline',
            unstakingPeriodInfo:
                'The unstaking period is currently {days, plural, one {~# day} other {~# days}}.',
            networkFeeWarning:
                'Network fees may exceed this amount. Your balance may decrease. Enter a higher amount.',
            reviewAndSign: 'Review & sign',
            amountLabel: 'Amount',
            stakeMaxButton: 'Stake max',
            unstakeMaxButton: 'Unstake max',
            withdrawalFeesRecommendation:
                'We recommend leaving {amount} {displaySymbol} so you can pay future network fees.',
            estimatedRewardsLabel: 'Estimated yearly rewards',
            validation: {
                amountIsZero: 'Amount must be greater than 0.',
                amountBelowMinimum: 'Amount must be at least {amount} {symbol}.',
                amountExceedsMax: 'The amount exceeds the maximum allowed value of {maxAmount}.',
                insufficientBalance: 'Insufficient balance to stake this amount.',
                feeBufferReserve:
                    'Insufficient funds remaining after the reserve for future network fees.',
                tooManyDecimals: 'Too many decimal places.',
            },
            estimatedRewardsPlaceholder: 'Enter amount to see rewards',
            withdrawalFeesBanner:
                "We've left {amount} {displaySymbol} in your account so you can pay future network fees.",
            insufficientBalanceBanner:
                'Not enough {displaySymbol}. Staking requires at least {minAmount} {displaySymbol} plus network fees.',
            insufficientBalanceBannerButton: 'Buy {displaySymbol}',
        },
        unstakeFormScreen: {
            validation: {
                amountIsZero: 'Amount must be greater than 0.',
                amountExceedsMax: 'The amount exceeds the maximum allowed value of {maxAmount}.',
                invalidUnstakeAmount:
                    "Due to recent Solana blockchain changes, this amount can't be unstaked.\n\nTry {higher}{higherFiat},\n\nor {lower}{lowerFiat}.",
                invalidUnstakeAmountHigherOnly:
                    "Due to recent Solana blockchain changes, this amount can't be unstaked.\n\nTry {higher}{higherFiat}.",
                insufficientBalance: 'Insufficient staked balance to unstake this amount.',
                tooManyDecimals: 'Too many decimal places.',
                amountBelowMin: 'The minimum amount to unstake is {minAmount} {networkSymbol}.',
            },
        },
        unstakeFlowScreen: {
            canClaimWarning:
                'You currently have {amount} from unstaking ready to claim. Claim it now, or wait until your new unstake is processed and claim everything at once.',
            instantlyAvailable: {
                label: 'Instantly available',
                infoTitle: 'Instantly available',
                infoDescription:
                    'The liquidity of the staking pool can allow for instant unstake of some funds. The remaining funds will follow the unstaking period.',
            },
            accountLimitBanner:
                'Due to Solana transaction size restrictions, you can unstake from {limit} accounts at once. In the next transaction you can unstake up to {amount} {symbol}. To unstake more, repeat the process.',
        },
        earnScreen: {
            otherOpportunities: 'Explore earn opportunities',
            depositsCard: {
                title: 'Earning balance',
                networkStaking: '{networkName} staking',
                stakingPositions: 'Staking positions',
                defiYieldPositions: 'DeFi Yield positions',
                availableRewards: 'Bonus rewards',
                claimRewardsButton: 'Claim rewards',
                rewardsSummary:
                    '{tokenCount, plural, one {<text>in</text><tokenIcons></tokenIcons><text>{tokenSymbol}</text>} other {<text>in</text><tokenIcons></tokenIcons><text># tokens</text>}}{accountCount, plural, one {} other {<text>across</text><accountIcon></accountIcon><text># accounts</text>}}',
                incompleteFiatTotal: 'Some fiat rates couldn’t load. Total may be incomplete.',
            },
            activeSheet: {
                stakingPositionsTitle: 'Staking positions',
                yieldPositionsTitle: 'Yield positions',
                stakingTitle: 'Your stakes',
                stablecoinYieldTitle: 'Your yields',
            },
            stablecoinYieldLoadError: {
                title: 'Unable to load yield opportunities',
                description:
                    'This may be due to a network or connectivity issue. Check your connection and try again.',
            },
            chooseAccountSheet: {
                stakingTitle: 'Choose account to stake',
                yieldTitle: 'Choose account to deposit',
                title: 'Choose account',
            },
            viewOnlyStakingAlert: {
                title: 'Connect & unlock your Trezor to start staking',
                description: "You can't stake {networkName} while your Trezor is disconnected.",
            },
            earnItem: {
                rewards: 'Rewards',
                pending: 'Activation pending',
            },
            infoModal: {
                title: 'Manage {earnType} in the Trezor Suite desktop app',
                subtitle: 'Go to the link below on your computer and download the desktop app.',
                copyLabel: 'Hold to copy',
            },
            enableNetworkModal: {
                title: 'Enable {networkName} to start staking',
                subtitle:
                    'Stake your crypto to help secure the {networkName} network and earn rewards in return.',
                cta: 'Enable {networkName}',
                viewOnlyAlert: {
                    title: 'Connect & unlock your Trezor to enable {networkName}',
                    description:
                        "You can't enable {networkName} while your Trezor is disconnected.",
                },
                defiYield: {
                    title: 'Enable {networkName} to start earning yield',
                    subtitle:
                        'Put your assets to work on the {networkName} network—deposit them into a vault and earn yield.',
                    cta: 'Enable {networkName}',
                },
                stablecoinYield: {
                    title: 'Enable {networkName} to use stablecoin yield',
                    subtitle:
                        'Add the {networkName} network to deposit eligible stablecoins and earn yield.',
                    cta: 'Enable {networkName}',
                },
            },
            adaInfo: 'Your ADA stays fully accessible while staked.',
            claimRewards: {
                title: 'Bonus rewards to claim',
                subtitle: 'Select an account to claim bonus rewards.',
            },
            title: 'Earn',
        },
        howStakeWorksScreen: {
            title: 'How {displaySymbol} staking works',
            subtitle:
                'Earn rewards by temporarily locking your {displaySymbol} and helping secure the network.',
            benefits: {
                first: {
                    title: '{apy}% APY with automatic compounding',
                    description: 'Rewards are automatically restaked.',
                },
                second: {
                    title: 'Staked {displaySymbol} is locked',
                    description: "You can't send or swap it while staked",
                },
                third: {
                    title: 'Unstake to get your funds in ~{days, plural, one {# day} other {# days}}',
                    description: {
                        ethereum:
                            'After staking activation, you can unstake anytime. In ~{days, plural, one {# day} other {# days}}, your funds will be ready to claim.',
                        solana: 'After staking activation, you can unstake anytime. In ~{days, plural, one {# day} other {# days}}, your funds will be ready to claim.',
                    },
                },
            },
            timelineCardTitle: 'Staking timeline',
            timelineBottomSheetTitle: 'Staking timeline & fees',
            stakingTimelineTitle: 'Staking',
            stakingTimeline: {
                first: {
                    title: 'Sign staking transaction',
                    description: 'Network fee',
                },
                second: {
                    titleEthereum: 'Staking activation',
                    titleSolana: 'Staking activation',
                    description: '~{entryPeriod, plural, one {# day} other {# days}}',
                    title: 'Staking activation',
                },
                third: {
                    titleEthereum: 'Receive weekly rewards',
                    titleSolana:
                        'Receive rewards every ~{days, plural, one {# day} other {# days}}',
                    description: '~{apy}% APY',
                    title: 'Receive weekly rewards',
                },
            },
            unstakeTimelineTitle: 'Unstake',
            unstakeTimeline: {
                first: {
                    title: 'Sign unstaking transaction',
                    description: 'Network fee',
                },
                second: {
                    titleEthereum: 'Staking deactivation',
                    titleSolana: 'Staking deactivation',
                    description: '~{unstakingPeriod, plural, one {# day} other {# days}}',
                    title: 'Leave staking pool',
                },
                third: {
                    title: 'Claim unstaked {symbol}',
                    description: 'Network fee',
                },
                fourth: {
                    title: 'Receive {symbol} in account',
                    description: 'Instantly',
                },
            },
        },
        howYieldWorksScreen: {
            defiYieldTitle: 'How DeFi Yield works',
            defiYieldSubtitle: 'Put your assets to work and earn yield.',
            wrappedNativeVault: {
                defiYieldTitle: 'How {nativeSymbol} vaults work',
                defiYieldSubtitle:
                    'You deposit {nativeSymbol}, other people borrow it, and the interest they pay becomes your earnings.',
            },
            benefits: {
                first: {
                    title: 'The deposited amount of {tokenSymbol} is always available.',
                    description: 'Withdrawal is instant.',
                },
                second: {
                    title: 'Automatic compounding',
                    description: 'Yield is automatically added and compounded.',
                },
                third: {
                    title: 'Deposit {tokenSymbol} to receive {vaultTokenSymbol}',
                    description: 'This is your vault position.',
                },
                fourth: {
                    title: "You'll also earn bonus rewards in {bonusRewardTokenName}.",
                    description: 'These must be claimed separately.',
                },
                wrappedNativeVault: {
                    first: {
                        title: 'This vault takes wrapped {nativeSymbol}',
                        description: 'You can wrap your {nativeSymbol} during the deposit.',
                    },
                    second: {
                        title: 'You put in {nativeSymbol} and get {vaultTokenSymbol} back',
                        description:
                            'Your receipt for the position. Value builds up in the position, not in the token count.',
                    },
                    third: {
                        title: 'Return the {vaultTokenSymbol} to withdraw',
                        description:
                            'Any time you want. This is how earnings become {nativeSymbol} you can spend.',
                    },
                    fourth: {
                        title: 'Bonus rewards you claim yourself',
                        description:
                            '{bonusRewardTokenSymbol} tokens, for a limited time, in the Earn tab.',
                    },
                },
            },
            timelineCardTitle: 'Deposit timeline',
            timelineBottomSheetTitle: 'Deposit timeline',
            depositTimelineTitle: 'Deposit',
            depositTimeline: {
                wrap: {
                    title: 'Wrap {nativeSymbol} to {tokenSymbol}',
                    description: 'Network fee',
                },
                first: {
                    title: 'Approve spending transaction',
                    description: 'Network fee',
                },
                second: {
                    title: 'Sign deposit transaction',
                    description: 'Network fee',
                },
                third: {
                    title: 'Your {vaultTokenSymbol} amount stays the same, but its value grows with every block',
                    description: '~{apy}% Rate',
                },
            },
            withdrawTimelineTitle: 'Withdraw',
            withdrawTimeline: {
                first: {
                    title: 'Sign withdrawal transaction',
                    description: 'Network fee',
                },
                unwrap: {
                    title: 'Unwrap {tokenSymbol} to {nativeSymbol}',
                    description: 'Network fee',
                },
                second: {
                    title: 'Receive {tokenSymbol} in account',
                    description: 'Instantly',
                },
            },
            claimTimelineTitle: 'Claim rewards',
            claimTimeline: {
                first: {
                    title: 'Sign claim transaction',
                    description: 'Network fee',
                },
                second: {
                    title: 'Receive {bonusRewardTokenSymbol} in account',
                    description: 'Instantly',
                },
            },
            title: 'How DeFi Yield works',
            subtitle: 'Put your assets to work and earn yield.',
        },
        yieldConsentsScreen: {
            terms: "By using the {providerName} protocol in this app, you agree to Trezor's <tos>Terms of Use</tos> and acknowledge <disclaimer>{providerName}'s Disclaimer</disclaimer>.",
            title: 'Before you continue',
            providerCard: {
                title: 'Deposit to {providerName}',
                firstItem:
                    '{providerName} maintains and protects your supplied {tokenSymbol} with their smart contracts, infrastructure, and technology.',
                secondItem:
                    "When you deposit, the responsibility for your funds' security transitions from your Trezor device to {providerName}.",
                thirdItem:
                    'Supplying assets involves smart contract risks. {providerName} applies rigorous security measures, but cannot guarantee against all losses.',
            },
        },
        yieldDepositFlowScreen: {
            step: 'Step {stepNumber} of {stepCount}',
            approvalStepTitle: 'Select amount & approve',
            modalTitle: 'Deposit',
            depositTransactionStepTitle: 'Deposit transaction',
            wrapStepTitle: 'Wrap {nativeSymbol} to {tokenSymbol}',
            wrapSubmitButton: 'Wrap {nativeSymbol}',
            wrapSkipButton: 'Skip',
            wrapReceivingLabel: 'Receiving',
            depositPendingTitle: 'Confirming deposit…',
            amountToDeposit: 'Amount to deposit',
            maxButton: 'Max',
            balance: 'Balance:',
            approvedAmount: 'Approved amount',
            approvalLimit: 'Approval limit',
            increaseApprovalLimit: 'Increase approval limit',
            revokeApproval: 'Revoke approval',
            skipApproval: 'Skip',
            perDeposit: 'Per deposit',
            estimatedRewardsLabel: 'Estimated yearly yield',
            approvalLimitSheet: {
                title: 'Select approval limit',
                perDeposit: {
                    description:
                        "Approve the exact amount for the vault. Valid until fully used or revoked, then you'll need to approve again and pay a network fee.",
                },
                unlimited: {
                    title: 'Unlimited',
                    description:
                        'Approve once and avoid future network fees. The vault can spend any amount until you revoke the approval.',
                    alert: 'If the vault is compromised, all your {tokenSymbol} may be lost.',
                },
            },
            validation: {
                amountIsZero: 'Amount must be greater than 0.',
                insufficientBalance: 'Insufficient {tokenSymbol} balance.',
                tooManyDecimals: 'Too many decimal places.',
            },
            alerts: {
                approvalUnavailable: {
                    title: 'Approval unavailable',
                    description: 'Approval failed. Check the amount and try again.',
                },
                approvalReviewUnavailable: {
                    title: 'Approval review unavailable',
                    description:
                        "Approval review couldn't be prepared. Check the selected fee and try again.",
                },
                revokeReviewUnavailable: {
                    title: 'Revoke approval review unavailable',
                    description:
                        "Revoke approval review couldn't be loaded. Check the selected fee and try again.",
                },
                revokeUnavailable: {
                    title: 'Revoke approval unavailable',
                    description:
                        "Revoke approval couldn't be loaded. Check the approval and try again.",
                },
                depositUnavailable: {
                    title: 'Deposit unavailable',
                    description: "Deposit couldn't be prepared. Check the amount and try again.",
                },
                approvalTooLow: {
                    title: 'Approval is too low. Change approval or lower the deposit amount.',
                    primaryButton: 'Change approval',
                },
                approvalIncreaseRequiresRevoke: {
                    title: 'To increase your approval, you must first revoke the current allowance.',
                },
                feeReserveTopUp: {
                    title: 'We recommend holding at least {amount} {nativeSymbol} to cover future network fees, including withdrawal.',
                },
                transactionFailed: {
                    title: 'Transaction failed',
                    description: 'Transaction failed on the network. Review details and try again.',
                },
                approvalResetNotSupported: {
                    title: 'Approval reset not supported',
                    description:
                        'This deposit needs an approval reset first. Revoking is not supported on mobile yet.',
                },
                insufficientFeeReserve: {
                    title: 'You need at least {amount} {nativeSymbol} to cover the network fees.',
                },
            },
            depositCompleteStepTitle: 'Deposit complete',
            depositMax: 'Deposit max',
        },
        yieldDepositRevokeScreen: {
            title: 'Revoke {tokenSymbol} spending',
            subtitle: 'Revoke this vault’s approved spending limit for your {tokenSymbol}.',
            lowLimitInfoAlert:
                'The spending limit is too low. Revoke the current spending limit and approve a higher amount.',
            account: 'Account',
            provider: 'Vault',
            limit: 'Limit',
            pendingTitle: 'Confirming revoke…',
        },
        yieldWithdrawFlowScreen: {
            withdrawalAmount: 'Withdrawal amount',
            maxButton: 'Max',
            deposited: 'Deposited:',
            withdrawPendingTitle: 'Confirming withdrawal…',
            modalTitle: 'Withdraw',
            withdrawStepTitle: 'Withdraw assets',
            unwrapStepTitle: 'Unwrap {tokenSymbol} to {nativeSymbol}',
            unwrapStepDescription:
                'You can also unwrap {tokenSymbol} anytime from the {networkName} account screen.',
            unwrapSubmitButton: 'Unwrap {tokenSymbol}',
            unwrapSkipButton: 'Skip',
            unwrapPendingTitle: 'Unwrapping in progress',
            amountToWithdraw: 'Amount to withdraw',
            amountExceedsDeposited: 'The amount exceeds your deposited balance.',
            networkFeeWarning:
                'Network fees may exceed this amount and your balance may decrease. Enter a higher amount.',
            maxWithdrawInfo:
                'Amount switched to {vaultTokenSymbol} to withdraw your entire balance, including yield earned up to the moment the transaction is processed.',
            title: 'Withdraw',
            supplied: 'Supplied:',
            maximumFee: 'Maximum fee',
            feeToBeCalculated: 'To be calculated',
            amountExceedsSupplied: 'The amount exceeds your supplied balance.',
            validation: {
                amountIsZero: 'Amount must be greater than 0.',
                tooManyDecimals: 'Too many decimal places.',
            },
            withdrawMax: 'Withdraw max',
        },
        yieldClaimFlowScreen: {
            title: 'Claim rewards',
            rewards: 'Bonus rewards',
            noRewards: 'No rewards to claim.',
            claimPendingTitle: 'Confirming claim…',
            feeWarning: {
                title: 'Network fees may exceed rewards.',
                description: 'Consider waiting for your rewards to grow before claiming.',
            },
            unverifiableFeeWarning: {
                title: "Rewards value can't be verified.",
                description:
                    "We couldn't determine the value of your rewards. Make sure the network fee doesn't exceed the rewards you're claiming.",
            },
            alerts: {
                reviewMismatch: {
                    title: "Claim couldn't be verified",
                    description:
                        "Reward details didn't match the transaction, so nothing was signed and no funds were moved. Tap Continue to retry with updated details. If the issue persists, contact Trezor Support.",
                },
            },
        },
        yieldDepositApprovalReviewScreen: {
            title: 'Confirm on Trezor',
            submitButton: 'Approve',
            successMessage: "You're all set",
        },
        yieldDepositRevokeReviewScreen: {
            title: 'Confirm on Trezor',
            submitButton: 'Revoke approval',
            successMessage: 'Revoke approval transaction signed',
        },
        yieldDepositReviewScreen: {
            title: 'Confirm on Trezor',
            submitButton: 'Deposit',
            successMessage: "You're all set",
        },
        yieldWithdrawReviewScreen: {
            title: 'Confirm on Trezor',
            submitButton: 'Withdraw',
            redeemSubmitButton: 'Redeem',
            successMessage: "You're all set.",
        },
        yieldClaimReviewScreen: {
            title: 'Confirm on Trezor',
            submitButton: 'Claim now',
            successMessage: "You're all set.",
        },
        yieldDepositCompleteScreen: {
            title: 'Deposit complete',
            subtitle: 'Your deposit is now earning yield in the vault.',
        },
        yieldWithdrawCompleteScreen: {
            title: 'Withdrawal complete',
            subtitle: 'Your funds have been withdrawn from the vault.',
        },
        yieldClaimCompleteScreen: {
            title: 'Claim complete',
            subtitle: 'Bonus rewards added to your balance.',
        },
        yieldCompleteScreen: {
            status: 'Status',
            completed: 'Completed',
            apy: 'APY',
            received: 'Received',
            rewards: 'Bonus rewards',
            sent: 'Sent',
            deposited: 'Deposited',
            withdrawalAmount: 'Withdrawal amount',
            backToOverview: 'Back to overview',
            sendAndBackToOverview: 'Send & go back to overview',
        },
        transactionCompleteScreen: {
            doneButton: 'Done',
            stakeTitle: 'Staking complete',
            stakeAmountLabel: 'Staked',
            stakeDescription:
                "You'll earn rewards after staking activation ({days, plural, one {# day} other {# days}}).",
            unstakeTitle: 'Unstaking complete',
            unstakeAmountLabel: 'Unstaked',
            claimTitle: 'Claim complete',
            claimAmountLabel: 'Claimed',
        },
        yieldReview: {
            outputs: {
                claimTitle: 'Claim rewards from',
                depositAmount: 'Deposit amount',
                depositDescription: 'Review details to deposit to vault.',
                depositTitle: 'Deposit',
                depositTo: 'Deposit to',
                intentTitle: 'Intent',
                providerTitle: 'Provider',
                redeemAmount: 'Redeem amount',
                redeemDescription: 'Review details to redeem from vault.',
                redeemFrom: 'Redeem from',
                redeemTitle: 'Redeem',
                rewardTokens: 'Reward tokens',
                withdrawAmount: 'Withdraw amount',
                withdrawDescription: 'Review details to withdraw from vault.',
                withdrawFrom: 'Withdraw from',
                withdrawTitle: 'Withdraw',
                wrapAmount: 'Wrap amount',
                wrapDescription: 'Review details to wrap the native coin.',
                wrapIntent: 'Wrap {nativeSymbol} to {tokenSymbol}',
                wrapTitle: 'Wrap',
                wrapTo: 'Wrap via',
                unwrapAmount: 'Unwrap amount',
                unwrapDescription: 'Review details to unwrap back to the native coin.',
                unwrapFrom: 'Unwrap via',
                unwrapIntent: 'Unwrap {tokenSymbol} to {nativeSymbol}',
                unwrapTitle: 'Unwrap',
            },
            alerts: {
                primaryButton: 'Go to homepage',
                wrap: {
                    signTransactionFailed: {
                        title: 'Transaction was not signed',
                        description: 'Review the transaction and sign it again.',
                    },
                    pushTransactionFailed: {
                        title: 'Wrap was not submitted',
                        description:
                            'The wrap transaction was signed but could not be submitted to the network.',
                    },
                    pendingTransactionConflict: {
                        title: 'Wrap was not submitted',
                        description:
                            'A transaction is already pending for this account. Wait for it to finish before trying again.',
                    },
                },
                unwrap: {
                    signTransactionFailed: {
                        title: 'Transaction was not signed',
                        description: 'Review the transaction and sign it again.',
                    },
                    pushTransactionFailed: {
                        title: 'Unwrap was not submitted',
                        description:
                            'The unwrap transaction was signed but could not be submitted to the network.',
                    },
                    pendingTransactionConflict: {
                        title: 'Unwrap was not submitted',
                        description:
                            'A transaction is already pending for this account. Wait for it to finish before trying again.',
                    },
                },
                approval: {
                    signTransactionFailed: {
                        title: 'Transaction was not signed',
                        description: 'Review the transaction and sign it again.',
                    },
                    pushTransactionFailed: {
                        title: 'Approval was not submitted',
                        description:
                            'The approval transaction was signed but could not be submitted to the network.',
                    },
                    pendingTransactionConflict: {
                        title: 'Approval was not submitted',
                        description:
                            'A transaction is already pending for this account. Wait for it to finish before trying again.',
                    },
                },
                revoke: {
                    signTransactionFailed: {
                        title: 'Transaction was not signed',
                        description: 'Review the transaction and sign it again.',
                    },
                    pushTransactionFailed: {
                        title: 'Approval revocation was not submitted',
                        description:
                            'The approval revocation transaction was signed but could not be submitted to the network.',
                    },
                    pendingTransactionConflict: {
                        title: 'Approval revocation was not submitted',
                        description:
                            'An approval revocation transaction is already pending for this account. Wait for it to finish before trying again.',
                    },
                },
                deposit: {
                    signTransactionFailed: {
                        title: 'Transaction was not signed',
                        description: 'Review the transaction and sign it again.',
                    },
                    pushTransactionFailed: {
                        title: 'Deposit was not submitted',
                        description:
                            'The deposit transaction was signed but could not be sent to the network.',
                    },
                    pendingTransactionConflict: {
                        title: 'Deposit was not submitted',
                        description:
                            'A transaction is already pending for this account. Wait for it to finish before trying again.',
                    },
                },
                withdraw: {
                    signTransactionFailed: {
                        title: 'Transaction was not signed',
                        description: 'Review the transaction and sign it again.',
                    },
                    pushTransactionFailed: {
                        title: 'Withdrawal was not submitted',
                        description:
                            'The withdrawal transaction was signed but could not be sent to the network.',
                    },
                    pendingTransactionConflict: {
                        title: 'Withdrawal was not submitted',
                        description:
                            'There is already a pending transaction for this account. Wait for it to finish before trying again.',
                    },
                },
                claim: {
                    signTransactionFailed: {
                        title: 'Transaction was not signed',
                        description: 'Review the transaction and sign it again.',
                    },
                    pushTransactionFailed: {
                        title: 'Claim was not submitted',
                        description:
                            'The claim transaction was signed but could not be submitted to the network.',
                    },
                    pendingTransactionConflict: {
                        title: 'Claim was not submitted',
                        description:
                            'A transaction is already pending for this account. Wait for it to finish before trying again.',
                    },
                },
            },
            depositCard: {
                title: 'Deposit',
            },
            withdrawCard: {
                title: 'Withdraw',
            },
            receiveCard: {
                title: 'Receive',
            },
            transactionDetailsCard: {
                title: 'Transaction details',
            },
            approvalCard: {
                title: 'Approve',
            },
            approvalDetailsCard: {
                title: 'Approval details',
                approvalLimit: 'Approval limit',
            },
        },
        staked: 'Stake',
        rewards: 'Rewards',
        rate: 'Rate',
        apyAbbr: 'APY',
        apyValueWithLabel: '{value} APY',
        aprValueWithLabel: '{value} APR',
        aprAbbr: 'APR',
        rateBreakdown: {
            apyTitle: 'Annual percentage yield (APY)',
            aprTitle: 'Annual percentage rate (APR)',
            apyFooter: 'APY may change over time.',
            aprFooter: 'APR may change over time.',
        },
        stakingRate: {
            apyDescription: 'Estimates yearly staking rewards with compounding.',
            aprDescription: 'Estimates yearly staking rewards without compounding.',
        },
        tron: {
            votes: 'Votes',
            allVotesAssigned: '{count, plural, one {# vote assigned} other {All # votes assigned}}',
            votesLeftBadge: '{count, plural, one {# vote left} other {# votes left}}',
            votesBottomSheet: {
                title: 'Assign all votes to earn more rewards.',
                description: 'Staking can currently be managed only in Trezor Suite for desktop.',
            },
            votesLeftNotice:
                '{count, plural, one {# vote left} other {# votes left}}. Vote to earn rewards.',
            readyToWithdrawAlert: '{amount} {displaySymbol} unstaked and ready to withdraw.',
            resources: {
                title: 'Resources',
                bandwidth: 'Bandwidth',
                energy: 'Energy',
                availableOfTotal: '{available} / {total}',
            },
            allVotesUsed: 'All {count} {count, plural, one {vote} other {votes}} used',
            unstakingCard: {
                title: 'Unstaking',
                readyInDaysAndHours:
                    'In ~{days, plural, one {# day} other {# days}} {hours, plural, one {# hour} other {# hours}}',
                readyInHours: 'In ~{hours, plural, one {# hour} other {# hours}}',
            },
            unstakingCardTitle: 'Unstaking (~{days} days)',
            votesRemaining:
                '{count, plural, one {1 unassigned vote} other {{count} unassigned votes}}',
            votesAlertText:
                '{count, plural, one {You have 1 unassigned vote. Assign it to earn more rewards.} other {You have {count} unassigned votes. Assign them to earn more rewards.}}',
        },
        notAvailable: 'Not available',
        apyNotAvailable: 'APY not available',
        apyPercentage: '~{apy}% APY',
        aprPercentage: '~{apy}% APR',
        rewardsEveryBlock: 'Rewards every block',
        positionValue: 'Position value',
        yearlyRewards: 'Your yearly yield',
        yearlyRewardsDeposited: '{amountWithSymbol} deposited',
        potentialRewards: 'Potential yearly yield',
        potentialRewardsIfYouAdd: 'If you add {amountWithSymbol}',
        tokenBalance: 'Token balance',
        notAvailableShort: 'N/A',
        yieldRateBadge: {
            apy: '{value}% APY',
            apr: '{value}% APR',
            rate: '{value}% Rate',
            upToApy: 'up to {value}% APY',
            upToApr: 'up to {value}% APR',
            upToRate: 'up to {value}% Rate',
        },
        zeroApyBadge: 'No rewards',
        messageSystem: {
            depositDisabled: 'Deposit is currently disabled.',
            withdrawDisabled: 'Withdrawal is currently disabled.',
            claimDisabled: 'Claim is currently disabled.',
            wrapDisabled: 'Wrapping is currently disabled.',
            unwrapDisabled: 'Unwrapping is currently disabled.',
        },
        claimReviewScreen: {
            title: 'Claim {displaySymbol}',
            reviewAndSignButton: 'Review & sign',
            amountLabel: 'Amount',
            instantClaimBanner: "You'll claim the {displaySymbol} instantly",
            accountLimitBanner:
                'Due to transaction size limits, you can claim from up to {limit} accounts per transaction. This transaction claims up to {amount} {symbol}. Repeat to claim the rest.',
            insufficientFeeBalance: {
                title: 'Insufficient {displaySymbol} to cover the transaction fee.',
                description: 'You only have {amount} available.',
            },
        },
        claimTransactionDataReviewScreen: {
            title: 'Confirm on Trezor',
            pendingTitle: 'Confirming claim…',
            amountLabel: 'Claiming amount',
            completeTitle: 'Claim complete',
            completeAmountLabel: 'Claimed',
            viewTransactionButton: 'Claim now',
            pushTransactionFailedAlert: {
                title: 'Transaction failed',
                description: 'Failed to complete your claim transaction. Try again.',
                primaryButton: 'Go to Dashboard',
            },
            pendingTransactionConflictAlert: {
                title: 'Pending transaction detected',
                description:
                    'A claim transaction is already pending for this account. Wait for it to confirm before claiming again.',
                primaryButton: 'Go to Dashboard',
            },
            signTransactionFailedAlert: {
                title: 'Transaction was not signed',
                description: 'Your account balance may have changed. Review and try again.',
                primaryButton: 'Try again',
            },
            successMessage: "You're all set",
        },
        stakingBottomSheet: {
            description:
                'Staking accounts can be viewed but not managed in the Trezor Suite mobile app.',
            title: 'Manage staking in the Trezor Suite desktop app',
        },
        claimSummaryOutputItem: {
            title: 'Total including fee',
        },
        stablecoinYield: 'Stablecoin yield',
        stakedAutomatically: 'Staked automatically',
        fullBalance: 'Full balance',
        adaStaysFullyAccessuble: 'Your ADA stays fully accessible while staked.',
        infoBanner: {
            updateProviderTitle: 'Save your ADA rewards by updating your staking provider',
            newProviderTitle: 'Earn ~{apy}% APY with our new provider',
            updateProviderButton: 'Update provider',
            providerReducingRewards:
                "You're earning nearly 0% in ADA rewards right now. Switch to Everstake to earn up to {apy}% APY. Your funds and past rewards are safe.",
            updateToNewProvider:
                'Update to our new provider, Everstake, and earn ~{apy}% APY. Your {symbol} with our previous provider is safe, and your rewards stay intact, though rates aren’t guaranteed.',
            rewardsReduced: 'Cardano staking rewards reduced',
        },
        goToVault: 'Go to vault',
        yieldInsufficientBalance: {
            title: "You don't have enough {tokenSymbol}",
            subtitle: 'Get more {tokenSymbol} in this account to start earning yield.',
            getButton: 'Get more {tokenSymbol}',
        },
        ratePercentage: '~{apy}% Rate',
        stakingInsufficientBalance: {
            title: "You don't have enough {displaySymbol}",
            subtitle: 'Minimum amount to stake is {minAmount} {displaySymbol}.',
            getButton: 'Get more {displaySymbol}',
        },
        rewardsPerEpoch: 'Next estimated reward',
        apy: 'Annual Percentage Yield',
        apr: 'Annual Percentage Rate',
        stakingCanBeManaged: 'Manage your staking accounts in the',
        trezorDesktop: 'Trezor Suite desktop app.',
        stakePendingCard: {
            totalStakePending: 'Pending stake',
            addingToStakingPool: 'Staking activation',
            activatingStake: 'Staking activation',
            totalStakeActivating: 'Pending stake',
            transactionPending: 'Transaction pending',
        },
        claimableCard: {
            claimable: 'Claimable',
            claimButton: 'Claim',
            readyToClaim: '{amount} ready to be claimed',
        },
    },
    moduleTrading: {
        keyboardToolbar: {
            max: 'Max',
        },
        paymentMethods: {
            bankTransfer: 'Bank Transfer',
            creditCard: 'Credit/Debit Card',
            sepa: 'SEPA',
            ach: 'Automated Clearing House',
            skrill: 'Skrill',
            neteller: 'Neteller',
            payid: 'PayID',
            dcinterac: 'Interac',
            fasterPayment: 'Faster Payment System',
        },
        providerSheet: {
            title: 'Providers',
            fixed: {
                title: 'Fixed-rate offers',
                titleOffers: 'Fixed-rate offers',
                description: 'Lock in your rate for 15 minutes by paying a higher fee.',
            },
            float: {
                title: 'Floating-rate offers',
                titleOffers: 'Floating-rate offers',
                description: 'Get an estimated rate that may adjust with real-time market changes.',
            },
            dex: {
                title: 'DEX',
                description:
                    'A decentralized exchange (DEX) allows you to trade {coinLabel} directly on the blockchain without the need for a central authority or intermediary.',
            },
            filters: {
                all: 'All',
                cex: 'CEX',
                dex: 'DEX',
                allProviders: 'All providers',
                centralized: 'Centralized',
                decentralized: 'Decentralized',
            },
            noProviders: 'No offers available.',
        },
        kyc: {
            noRefund: 'KYC may be required in exceptional cases.',
            yesRefund: 'KYC may be required in exceptional cases.',
            kycRequired: 'KYC is required.',
        },
        tradingScreen: {
            receiveAccount: 'Receive account',
            receiveMethod: 'Receive method',
            paymentMethod: 'Payment method',
            noPaymentMethod: 'No payment method selected',
            noReceiveMethod: 'No receive method selected',
            selectedProvider: 'Selected provider',
            selectedPaymentMethod: 'Selected payment method',
            selectedReceiveMethod: 'Selected receive method',
            provider: 'Provider',
            quotesLoadingLabel: 'Searching for your best offer...',
            baseCurrencyAmountLabel: 'Amount in base currency',
            footer: {
                providerDisclaimer: 'This service is offered by {companyName}, not Trezor.',
                termsApply: 'Terms apply',
                termsAndConditionsGeneric:
                    'This service is offered by a third-party provider, not Trezor. Provider’s terms apply.',
                howTradingWorksSheet: {
                    title: 'How trading works',
                    sheetTitle: 'How trading with Trezor works',
                    item1: 'Trezor compares trusted exchange providers to find the best offer.',
                    item2: 'Providers use your location to show relevant offers.',
                    item3: 'Trezor never sees your payment or KYC data.\n<text>It’s shared only with the provider if you complete your trade.</text>',
                    item4: 'How fees are calculated',
                    item5: "Trezor's Terms of Use",
                },
                termsOfProvider:
                    'This service is offered by {companyName}, not Trezor. <link>Terms apply</link>',
            },
            balance: 'Balance:',
            providerOffer: 'Provider offer: {amount}',
            tabs: {
                buy: 'Buy',
                sell: 'Sell',
                exchange: 'Swap',
                settings: 'Advanced settings',
                concierge: 'Concierge',
            },
            concierge: {
                noProvidersAvailable: 'No providers available for this country.',
                alert: {
                    labelBuy:
                        'For buys over 50,000 EUR, use Concierge for competitive, private, and secure trades.',
                    labelSell:
                        'For sells over 50,000 EUR, use Concierge for competitive, private, and secure trades.',
                    ctaBuy: 'Buy with Concierge',
                    ctaSell: 'Sell with Concierge',
                },
                infoCard: {
                    title: 'Large trades, made simple',
                    description:
                        'Get private, competitive pricing for trades over 50,000 EUR, handled by a dedicated specialist.',
                    items: {
                        pricing: {
                            title: 'Competitive pricing',
                            description: 'Avoid slippage and get a tailored quote for your trade.',
                        },
                        specialist: {
                            title: 'Dedicated specialist',
                            description:
                                'One expert handles your trade and answers all your questions.',
                        },
                        execution: {
                            title: 'Expedited execution & settlement',
                            description:
                                'Lock in your price instantly. Funds typically arrive the next business day.',
                        },
                    },
                },
            },
            kycRequired: 'KYC is required.',
            buttons: {
                buyVia: 'Buy with {providerName}',
                sellVia: 'Sell with {providerName}',
                continue: 'Continue',
                revoke: 'Revoke approval',
            },
        },
        selectFiat: {
            sell: {
                title: 'You get',
                amountLabel: 'You get',
            },
            buy: {
                title: 'You pay',
                amountLabel: 'You pay',
            },
            buttonTitle: 'Select fiat currency',
        },
        selectCoinToSell: {
            title: 'You pay',
            amountLabel: 'You pay',
        },
        selectCoin: {
            title: 'You get',
            buttonTitle: 'Select asset',
            amountLabel: 'You get',
            amountNotAvailableAlert: {
                title: 'Not available yet',
                description: "Currently, swaps only let you enter the amount you're paying.",
            },
        },
        assetSwitcher: {
            buttonAccessibilityLabel: 'Switch assets',
            inactiveNetworkAlert: {
                title: 'Pay with another asset',
                description:
                    'To pay with {asset} on {network}, first turn on this network in Settings.',
            },
        },
        fiatCurrencySheet: {
            title: 'Currency',
            emptyTitle: 'Currency not found',
            emptyDescription: 'Check the spelling or browse the list to select an option.',
            searchInputPlaceholder: 'Search country or ticker',
        },
        tradeableAssetsSheet: {
            title: 'Assets',
            emptyTitleText: 'No coin or token found',
            emptyDescriptionText: 'Check the spelling or browse the list to select an asset.',
            searchInputPlaceholderText: 'Search',
            allFilterTabTitle: 'All',
            networkPickerLabel: 'Network',
            networksSheet: {
                title: 'Show assets on',
                allNetworks: 'All networks',
                clearFilter: 'Clear filter',
            },
            favouritesTitle: 'Favorites',
            allTitle: 'All assets',
            favouritesAdd: 'Add to favorites',
            favouritesRemove: 'Remove from favorites',
            emptyTitle: 'Coin not found',
            emptyDescription: 'Check the spelling or browse the list to select an option.',
            searchInputPlaceholder: 'Search tokens or address',
        },
        accountScreen: {
            accountEmpty: {
                title: 'No account',
                activate: 'Activate {network}',
                viewOnly: {
                    description: 'You need to connect your device to add a new account.',
                    title: 'Account not found',
                },
                networkNotEnabled: {
                    noAccountDescription: 'No accounts match the selected asset.',
                    title: 'Account not found',
                    description: 'No account found for selected asset.',
                },
                portfolioTracker: {
                    description:
                        "You don't have an account for this asset imported in the Portfolio Tracker.",
                    title: 'Account not found',
                },
            },
            addressEmpty: {
                title: 'Address not found',
                description: 'Check the spelling or browse the list to select an option.',
            },
            titleStep1: 'Select account',
            receiveAddressTitle: 'Receive address',
            searchPlaceholder: 'Search',
            newAddress: 'New address',
            usedAddresses: 'Used addresses',
            step2Hint: 'Select to display account addresses',
            balanceFiat: 'Balance in fiat',
            balanceCrypto: 'Balance in {coinLabel}',
        },
        validators: {
            min: 'Minimum is {min}',
            max: 'Maximum is {max}',
            noQuotes: 'No offers found. Adjust the currency, assets, or amounts.',
            insufficientBalance: 'Insufficient funds',
            dustLimit: 'Amount is lower than the dust limit',
            networkReserve: 'Not enough {displaySymbol} remaining after reserving network fees',
        },
        tradingBuyPreviewScreen: {
            title: 'Complete your buy with {companyName}',
            subtitle: 'You’ll be redirected to the provider’s website to finish the payment.',
            buyVia: 'Buy with {companyName}',
            youPay: 'You pay',
            youGet: 'You get',
        },
        transactionSimulation: {
            title: 'Simulation powered by Blockaid',
            simulating: 'Simulating transaction',
            continueAnyway: 'Continue anyway',
            backToTradeForm: 'Back to trade form',
            issues: {
                priceImpact: {
                    title: "You'll lose {percent} in value",
                    bullet: "You'll lose {percent} in value.",
                    description:
                        'Low market liquidity is affecting this swap. Try another provider or wait for the market to stabilize.',
                },
                highRisk: {
                    title: 'High-risk swap detected',
                    description:
                        "This swap was flagged as unsafe. The provider's contract interaction may put your funds at risk. Choose another provider.",
                },
                slippageTooLow: {
                    title: 'Slippage is too low',
                    description:
                        'This swap might fail with your current slippage. Your funds are safe, but the network fee won’t be refunded. Increase slippage or choose another provider.',
                },
            },
        },
        tradingExchangePreviewScreen: {
            title: 'Swap',
            fromAccount: 'From',
            toAccount: 'To',
            details: 'Transaction details',
            providerNamePlaceholder: 'Provider',
            providerReceiveAddressLabel: "{providerName}'s receive address",
            providerContractAddressLabel: "{providerName}'s contract address",
            confirmationAlertTitle: 'Failed to confirm offer.',
            approvalSuccessAlert: 'Spending approval confirmed.',
            eip712Info: {
                title: "You're swapping with {providerName}",
                bullet1: 'Simply sign the order—no need to send transactions manually',
                bullet2: 'No gas fees—the smart contract covers everything automatically',
                bullet3:
                    'Your swap may be completed in multiple parts, depending on market conditions',
            },
            fiatDeviationWarning: 'Receiving {percent} less in estimated value.',
        },
        tradingSellPreviewScreen: {
            headerTitle: 'Continue your sell on {companyName}',
            subtitle:
                'Complete all the steps on the {companyName} website, then return to confirm the transaction on your Trezor.',
            sellVia: 'Sell with {companyName}',
            youPay: 'You pay',
            youGet: 'You get',
            fromAccount: 'From',
            toFiat: 'To',
            bankAccount: 'Bank account',
            verified: 'Verified',
            notVerified: 'Not verified',
            bankAccountSheetTitle: 'Select an account',
            providerStatus: {
                confirming: 'Provider confirming your sale',
                waitingForAddress: "Waiting for the provider's receive address",
                upTo30Seconds: 'This may take up to 30 seconds.',
                startOver:
                    "If you didn't finish all steps on the provider's site, go back and start a new sell. Your funds are safe.",
                cannotBeCompletedAlert: {
                    title: 'Sell failed',
                    description:
                        "We didn't receive confirmation from the provider. Your funds are safe in your account.",
                    button: 'Sell again',
                },
            },
            title: 'Sell',
        },
        tradingSellCompletionScreen: {
            finishingTitle: 'Finishing up with {companyName}',
            finishingSubtitle:
                'You’ll confirm on your Trezor once they’re done. Closed {companyName} early? Go back and start a new sell.',
            sendTitle: 'Send your {cryptoSymbol} to {companyName}',
            sendSubtitle: 'Check the amount and address on your Trezor before confirming.',
            confirmOnTrezorAndSend: 'Confirm on Trezor & send',
        },
        composeAllowanceError: 'Failed to estimate approval fees. Try again.',
        confirmApprovalError: 'Failed to confirm approval. Try again.',
        tradingExchangeApprovalScreen: {
            approveTitle: 'Approve {symbol} spending',
            approveSubtitle: 'Approve provider to spend your {symbol} to swap.',
            revokeSuccessAlert: 'Revoke successful. Set a higher limit.',
            lowLimitInfoAlert:
                "You've approved this token, but the limit is too low. Increase it to continue.",
            limitLabel: 'Limit',
            currentLimitLabel: 'Current limit',
            newLimitLabel: 'New limit',
            unlimitedLabel: 'Unlimited',
            approveErrorAlert: 'Failed to approve token. Try again.',
        },
        tradingExchangeRevokeScreen: {
            revokeTitle: 'Revoke {symbol} spending',
            revokeSubtitle: 'Revoke provider permission to spend your {symbol} to swap.',
            lowLimitInfoAlert: 'Spending limit too low. Revoke it and approve a higher amount.',
            limitLabel: 'Limit',
            revokeErrorAlert: 'Error revoking spending limit. Try again.',
        },
        tradingReviewOutputs: {
            title: 'Confirm on Trezor',
            submitButton: 'Send transaction',
            expiredAlert: {
                title: 'Transaction confirmation expired',
                description:
                    'Not confirmed on your Trezor in time. Go back to the summary to try again.',
                button: 'Back to summary',
            },
            errorAlert: {
                title: 'Transaction failed',
                prepareTransactionDescription: "We couldn't prepare the transaction. Try again.",
                signTransactionDescription: "Your Trezor couldn't sign the transaction. Try again.",
                pushTransactionDescription:
                    "The transaction couldn't be sent to the network. Try again.",
                quoteExpiredDescription: 'The quote expired. Go back and get a new quote.',
                providerNoResponseDescription: "The trading provider didn't respond. Try again.",
                paymentRequestDescription: "Payment request couldn't be created. Try again.",
                deviceNotConnectedDescription: 'Connect your Trezor and try again.',
                nonceDescription: "Nonce couldn't be generated. Try again.",
                verifyAddressDescription: "Address couldn't be verified. Try again.",
            },
            signData: {
                heading: 'Sign EIP-712 typed data',
                address: 'Address',
                domain: 'Domain',
                message: 'Message',
            },
            tradedAssets: {
                recipient: 'Recipient',
            },
        },
        tradingConfirmationScreen: {
            approveHeaderTitle: 'Approve {symbol} spending',
            revokeHeaderTitle: 'Revoke {symbol} approval',
            approveTitle: 'Confirming approval',
            revokeTitle: 'Confirming revoke',
            subtitle: 'This may take a few moments.',
            pending: 'Pending',
            error: 'Failed to confirm transaction. Try again.',
            date: 'Date',
            transactionId: 'Transaction ID',
            exploreInBlockchain: 'Explore on blockchain',
            approvalPendingAlert:
                'Your approval is still processing. When confirmed, you’ll be able to use this approval with the same provider.',
            revocationPendingAlert:
                'Your revocation is still processing. When confirmed, the provider will no longer be able to spend your tokens.',
        },
        exchangeApprovalLimitSheet: {
            title: 'Set limit',
            unlimitedCard: {
                info: 'Approve once and avoid future network fees. This provider can spend any amount until you revoke the approval.',
                alert: 'If the provider is compromised, all your {coinSymbol} may be lost.',
            },
            limitedCard: {
                info: 'Approve this amount for the provider. Valid until used or revoked, after which a new approval and network fee will be required.',
            },
        },
        exchangeTradePreviewCard: {
            account: 'Account',
        },
        tradeHistory: {
            list: {
                title: 'Trade history',
            },
            button: {
                title: 'Trade history',
            },
            tabs: {
                all: 'All trades',
                exchange: 'Swaps',
                buy: 'Buys',
                sell: 'Sells',
            },
            filteredEmptyState: {
                exchange: 'No swaps yet',
                buy: 'No buys yet',
                sell: 'No sells yet',
                showAll: 'Show all trades',
            },
            emptyState: {
                title: 'No trades yet',
                description: 'Your trades will appear here and you can track their status.',
                button: 'Back to trade form',
            },
            export: {
                button: 'Export previous trades',
                confirmButton: 'Download CSV',
                exportSuccessfulToast: 'Trade history exported.',
                exportFailedToast: 'Trade history export failed.',
                fileSavingNotSupportedToast: 'Saving files is not supported on this device.',
                columns: {
                    orderId: 'Trade ID',
                    date: 'Date and time',
                    type: 'Type',
                    spentAmount: 'Spent amount',
                    spendTicker: 'Spend ticker',
                    spendNetwork: 'Spend network',
                    spendTransactionId: 'Spend transaction ID',
                    receiveAmount: 'Receive amount',
                    receiveTicker: 'Receive ticker',
                    receiveNetwork: 'Receive network',
                    provider: 'Provider',
                    status: 'Status',
                    receiveTransactionId: 'Receive transaction ID',
                    paymentId: 'Payment ID',
                },
            },
            statusIcon: {
                success: 'Successful trade',
                error: 'Failed trade',
                warning: 'Trade requires attention',
                pending: 'Trade in progress',
            },
            timeAt: '{date} at {time}',
            transactionId: 'Trans. ID: {orderId}',
            detail: {
                info: {
                    youPayLabel: 'You pay',
                    youGet: 'You get',
                    fromAccount: 'from {accountLabel}',
                    toAccount: 'to {accountLabel}',
                    tradeId: 'Trade ID',
                    paymentMethod: 'Payment method',
                    payoutMethod: 'Payout method',
                    provider: 'Provider',
                    placed: 'Placed',
                    rate: 'Rate',
                    fixed: 'Fixed',
                    floating: 'Floating',
                    mevProtection: 'MEV protection',
                    maximumSlippage: 'Maximum slippage',
                    minimumReceivedAmount: 'Minimum received amount',
                    explanation: {
                        fixedRate: {
                            title: 'Fixed-rate offer',
                            description: 'The final amount won’t change as the market moves.',
                        },
                        floatingRate: {
                            title: 'Floating-rate offer',
                            description: 'The final amount can change as the market moves.',
                        },
                        mevProtection: {
                            description:
                                'Helps protect your swap from manipulation and unfair price changes.',
                        },
                        maximumSlippage: {
                            description:
                                'The most the rate can change before the swap fails. Network fees still apply.',
                        },
                    },
                },
                actionButton: {
                    contactProvider: 'Contact {providerName}',
                    startNew: {
                        buy: 'Start new buy',
                        sell: 'Start new sell',
                        exchange: 'Start new swap',
                    },
                },
                paymentInterruptionBanner: {
                    title: "Left the provider's website before paying?",
                    description: "You haven't been charged. Go back and create a new trade.",
                },
                supportBanner: {
                    title: 'Need help with your trade?',
                },
                statusStepper: {
                    estimatedTime: 'Estimated time',
                    transactionId: 'Transaction ID',
                    customer: {
                        buy: {
                            processingTitle: 'Waiting for payment',
                            processingDescription:
                                'Payment confirmations reach us through the provider, so this can take a while.',
                            completedTitle: 'Payment received',
                        },
                        sell: {
                            processingTitle: 'Sending transaction',
                            completedTitle: 'Transaction sent',
                        },
                        exchange: {
                            processingTitle: 'Sending transaction',
                            dex: {
                                processingTitle: 'Swapping on {providerName}',
                                completedTitle: 'Swapped on {providerName}',
                            },
                        },
                    },
                    provider: {
                        label: 'Provider',
                        buy: {
                            pendingTitle: '{providerName} will process your buy',
                            processingTitle: '{providerName} is processing your buy',
                            completedTitle: '{providerName} has processed your buy',
                        },
                        sell: {
                            pendingTitle: '{providerName} will process your sell',
                            processingTitle: '{providerName} is processing your sell',
                            completedTitle: '{providerName} has processed your sell',
                            description:
                                'Your rate is locked, so you’ll get exactly what you see. Once your sell is processed, {providerName} will send the funds to your account. Check your account to see if they’ve arrived.',
                        },
                        exchange: {
                            pendingTitle: '{providerName} will process your swap',
                            processingTitle: '{providerName} is processing your swap',
                            completedTitle: '{providerName} has processed your swap',
                        },
                        checkStatus: 'Check status on {providerName}',
                    },
                },
                header: {
                    unknownProviderName: 'the provider',
                    buy: {
                        processing: {
                            title: 'Your buy is being processed',
                            description:
                                'You can leave this screen. View your buy status anytime in trade history.',
                        },
                        completed: {
                            title: 'Buy complete',
                            description:
                                'Funds are in your account. View your buy in trade history.',
                        },
                        failed: {
                            title: 'Buy failed',
                            description:
                                "Your transaction failed or was rejected. Your payment method hasn't been charged.",
                        },
                    },
                    sell: {
                        processing: {
                            title: 'Your sell is being processed',
                            description:
                                'You can leave this screen. View your sell status anytime in trade history.',
                        },
                        completed: {
                            title: 'Sell complete',
                            description:
                                'Funds are in your account. View your sell in trade history.',
                        },
                        failed: {
                            title: 'Sell failed',
                            description:
                                'Your transaction failed or was rejected. The funds are in your account.',
                        },
                    },
                    exchange: {
                        processing: {
                            title: 'Your swap is being processed',
                            description:
                                'You can leave this screen. Check swap status anytime in trade history.',
                        },
                        completed: {
                            title: 'Swap complete',
                            description:
                                'Funds are in your account. View your swap in trade history.',
                        },
                        kyc: {
                            title: 'KYC requested',
                            description:
                                'The provider has marked this transaction as “suspicious” and you may be required to complete their KYC process to finish the trade. Contact {providerName}’s support to proceed.',
                        },
                        returned: {
                            title: 'Swap returned',
                            description:
                                'Your funds have been returned to your account. Reach out to {providerName}’s support if you have any issues.',
                        },
                    },
                },
                paid: 'You paid',
                received: 'You get',
                toAccount: 'To',
                fromAccount: 'From',
                issued: 'Issued',
                provider: 'Provider',
                method: 'Via',
                orderId: 'Order ID:',
                errorAlert: {
                    title: 'Transaction failed',
                    buyDescription:
                        "Your transaction failed or was rejected. Your payment method hasn't been charged.",
                    sellDescription:
                        'The transaction didn’t go through. Your funds are safe in your account.',
                    swapDescription:
                        'The transaction didn’t go through. Your funds are safe in your account.',
                    description:
                        "Your transaction failed or was rejected. Your payment method hasn't been charged.",
                },
                waitingAlert: {
                    title: 'Waiting for your payment ...',
                    description: "Click to complete your details on the provider's site.",
                    button: 'Proceed to pay',
                },
                convertingAlert: {
                    title: 'Converting your crypto...',
                    description: 'Your swap is being processed. This may take a few minutes.',
                },
                kycAlert: {
                    title: 'KYC is required',
                    description:
                        'Complete the identity verification process to continue with your transaction.',
                    button: 'Go to provider support',
                },
                sendingAlert: {
                    title: 'Sending your crypto...',
                    description: 'Your transaction is being processed. Wait for confirmation.',
                },
                buy: 'Buy',
                exchange: 'Swap',
                sell: 'Sell',
                checkOrderStatus: 'Check your order status on the provider’s website.',
                providerSupport: 'Go to provider support',
            },
            status: {
                badge: 'Trade status badge',
                loginRequest: 'Pending',
                requesting: 'Requesting',
                submitted: 'Submitted',
                approvalPending: 'Approval pending',
                waitingForUser: 'Waiting for user',
                success: 'Success',
                error: 'Rejected',
                blocked: 'Blocked',
                siteActionRequest: 'Site action requested',
                sendCrypto: 'Send {coinLabel}',
                pending: 'Pending',
                cancelled: 'Canceled',
                refunded: 'Refunded',
                loading: 'Loading...',
                confirm: 'Confirm',
                sending: 'Sending',
                confirming: 'Confirming',
                converting: 'Converting',
                ApprovalRequired: 'Approval required',
                signData: 'Sign data',
                kyc: 'KYC',
            },
        },
        error: {
            deviceOfflineDescription:
                'Trading requires an internet connection. Check your mobile phone settings and try again.',
        },
        defaultSearchLabel: 'Search',
        notSelected: 'Not selected',
        networkName: 'Network name',
        providerListItem: {
            rate: 'Rate',
            decentralizedExchange: 'Decentralized exchange',
            centralizedExchange: 'Centralized exchange',
            anonymous: 'Anonymous',
            noIdentityVerification: 'No identity verification (KYC).',
            kycRequired: 'KYC is required',
            lessToReceiveThanRequested: '{percent} less to receive than requested ({amount})',
        },
        myAssetScreen: {
            title: 'Your assets',
            searchInputPlaceholder: 'Search assets',
            emptyTitle: 'No assets found',
            emptyDescription: 'No assets available for this operation.',
            noPair: {
                note: 'No pair',
                toast: 'No trading pair',
            },
            lowBalance: 'Low balance',
            nonTradeable: 'Non-tradable',
        },
        slippage: {
            title: 'Maximum slippage',
            description:
                'Limit how much the rate can change before the transaction fails. Network fees always apply.',
            confirm: 'Confirm custom slippage',
            inputLabel: 'Slippage',
            maxSlippageLabel: 'Max. slippage',
            validation: {
                required: 'Slippage is required.',
                notNumber: 'Slippage must be a number.',
                outOfRange: 'Slippage must be between {min}% and {max}%.',
            },
            summary: {
                offered: 'Swap offer',
                deduction: 'Maximum slippage',
                minimum: 'Minimum received',
            },
        },
        browser: {
            noURL: 'No URL provided',
            browserLocked: 'Browser is locked.',
            browserError: 'An error occurred while opening the browser.',
        },
        advancedSettings: {
            slippage: {
                title: 'Maximum slippage',
                description:
                    "Set the maximum difference you're willing to accept. Higher means more likely to succeed, while lower may fail but protects your price.",
                confirm: 'Confirm custom slippage',
                inputLabel: 'Slippage',
            },
        },
        myAssetSheet: {
            title: 'Your assets',
            searchInputPlaceholder: 'Search assets',
            emptyTitle: 'No assets found',
            emptyDescription: 'No assets available for this operation.',
            noPair: {
                note: 'No pair',
                toast: 'No trading pair',
            },
            nonTradeable: '+ {count} non-tradeable {count, plural, one{token} other{tokens}}',
        },
    },
    feedbackForm: {
        title: 'How was your experience?',
        description: 'Your feedback helps us improve. Tell us what you think.',
        submitButton: 'Send feedback',
        submitError: 'Could not send feedback. Try again.',
        successTitle: 'Thanks!',
        successDescription: 'We value your feedback.',
    },
    firmware: {
        title: 'Firmware',
        version: 'Version {firmwareVersion}',
        typeUniversal: 'Universal',
        typeBitcoinOnly: 'Bitcoin-only',
        updateNotAvailable: 'Firmware update disabled',
        seedBottomSheet: {
            title: 'We recommend checking your backup before updating device firmware.',
            description:
                'In the unlikely event of a firmware update issue, you may need your wallet backup to restore access. Check your wallet backup before you continue.',
            continueButton: 'Install firmware',
            checkBackupButton: 'Check wallet backup',
        },
        versionCard: {
            title: 'Firmware',
            status: {
                upToDate: 'Up to date',
                updateAvailable: 'Update available',
                updateRequired: 'Update required',
            },
            currentFirmware: 'Current firmware version',
            newFirmware: 'New firmware version',
        },
        languageCard: {
            title: 'Language',
            betaBadge: 'Beta',
        },
        changeLanguage: {
            success: 'Language changed to {languageName}',
            failure: {
                title: 'Translation download failed',
                description: 'Check your internet connection and try again.',
            },
        },
        updateCard: {
            newVersionAvailable: 'New firmware is available',
        },
        changelog: {
            button: "See what's new",
            title: "See what's new",
            changelogUnavailable: 'No changelog available',
        },
        firmwareInfoScreen: {
            title: {
                update: 'Firmware update',
                install: 'Firmware installation',
            },
            subtitle: "Firmware is your Trezor's operating system.",
            list: {
                item1: {
                    update: 'This firmware update may take some time to complete.',
                    install: 'Firmware installation may take a while.',
                },
                item2: '<b>Keep the app open during installation</b> —closing it could corrupt the firmware. ',
                item3: {
                    update: 'While the firmware is updating, leave your phone as is. It will remain on throughout the update.',
                    install:
                        'While the firmware is installing, leave your phone as is. It will remain on throughout the installation.',
                },
            },
            installButton: 'Install now',
            updateButton: 'Update now',
            cancelButton: 'Cancel installation',
        },
        firmwareUpdateScreen: {
            updateFirmware: 'Update firmware',
            skipButton: 'Skip',
            title: 'Firmware update',
            subtitle: 'Firmware is your Trezor’s operating system.',
        },
        firmwareUpdateProgress: {
            generalSubtitle: "Firmware is your Trezor's operating system.",
            initializing: {
                title: 'Preparing your Trezor',
            },
            confirming: {
                title: 'Confirm firmware update on your Trezor',
            },
            restarting: {
                title: 'Restarting Trezor',
            },
            completed: {
                title: 'Firmware installed',
                subtitle: 'You’re all set.',
            },
            error: {
                title: 'Update failed',
            },
            doNotCloseApp: {
                alertBox: {
                    title: 'Keep the app open',
                    button: 'Why?',
                },
                alert: {
                    title: 'Leaving the app would corrupt the firmware and you’d need to start the installation over.',
                    button: 'Got it',
                },
            },
            trezorFacts: {
                '1': 'Born in Prague and created by SatoshiLabs, Trezor continues to stand proudly independent.',
                '2': 'In 2014, Trezor introduced the world’s first hardware wallet, the Trezor Model One.',
                '3': 'Trezor began as a side project in 2011, created by its founders, Stick and Slush.',
                '4': 'Trezor, which means "vault" in Czech, is designed with security at its core.',
                '5': 'Trezor’s hardware and firmware are completely open-source, giving you full transparency and control.',
                '6': 'Trezor’s initial prototypes were created on Raspberry Pi boards.',
                '7': 'Trezor played a key role in shaping industry wallet standards, including BIP-39 and BIP-44.',
                '8': 'Trezor co-founder Marek "Slush" Palatinus launched the first Bitcoin mining pool.',
                '9': 'Since 2023, Trezor has taken direct control of its chip supply chain to enhance security.',
                '10': 'Trezor has earned the trust of users in over 150 countries worldwide.',
                '11': 'In January 2025, Trezor introduced the Trezor Safe 5 Freedom Edition, a limited release of just 2,100 devices.',
                title: 'Did you know?',
            },
            retryButton: 'Retry',
            contactSupportButton: 'Contact Trezor Support',
            stuckButton: 'Troubleshooting tips',
        },
        stuckedBottomSheet: {
            part1: {
                title: 'Make sure you have your wallet backup',
                description:
                    'Having your wallet backup is crucial. Troubleshooting might corrupt the firmware, requiring reinstallation.',
                continueButton: 'I have my wallet backup ready',
                closeButton: 'Cancel',
            },
            part2: {
                title: 'Troubleshooting tips',
                subtitle: 'Try the steps below to continue installing the firmware.',
                gotItButton: 'Got it',
                tip1: 'Reconnect the cable to your phone',
                tip2: 'Try a different cable',
                tip3: 'Check the cable fits the connector properly.',
            },
        },
    },
    banner: {
        blackFridayHolidayPromoBanner: {
            ts7AccessoryPack: 'Complete your setup',
            keepMetal: 'Back up your wallet',
            ts3Gift: 'A gift for someone close',
            ts3Backup: 'Get a backup device',
            ts7CompleteKit: 'Gift the full setup',
            egiftCard: 'Give a Trezor eGift Card',
            ts7Upgrade: 'Your next Trezor',
            button: 'Buy',
        },
        stellarLimitedHistoryBanner: {
            title: 'Transaction history limited to 12 months',
            description:
                'This view only shows transactions from the past 12 months. For older activity, check the blockchain explorer.',
            confirmButton: 'Got it',
        },
        solanaLimitedHistoryBanner: {
            title: 'Only the most recent 100 transactions per token are shown',
            description: 'For the full history, view on the blockchain explorer.',
            confirmButton: 'Got it',
        },
        defiYieldPromoBanner: {
            title: 'Put your assets to work securely',
            button: 'Get started',
        },
        ethVaultPromoBanner: {
            title: 'Earn with ETH',
            button: 'Explore vault',
        },
        tradingExperiencePromoBanner: {
            title: 'Trading in Suite just got an upgrade',
            button: "See what's new",
        },
        trezorSafe7PromoBanner: {
            title: 'Introducing Trezor Safe 7',
            button: 'Learn more',
        },
    },
    atoms: {
        animatedDoubleView: {
            defaultSwitchLabel: 'Switch',
        },
    },
    transactionManagement: {
        stayOnScreenAlert: {
            title: 'Leave this screen?',
            removeButton: 'Leave',
            stayButton: 'Stay',
        },
        networkReserveBanner: {
            title: 'We’ve reserved {amount} {displaySymbol} to cover any extra network fees.',
            buttonTitle: 'Manage',
        },
        txValidityTimer: {
            countdown: '{seconds}s left to confirm',
            confirming: 'Confirming transaction...',
            expiredTitle: 'Transaction expired',
            expiredAlert: {
                title: 'Transaction confirmation expired',
                description: 'Your funds are safe. Try again to continue.',
            },
        },
        fees: {
            levelUnavailable: 'Unavailable',
            levels: {
                low: 'Low',
                normal: 'Normal',
                high: 'High',
            },
            description: {
                title: {
                    general: 'Transaction fee',
                    ethereum: 'Maximum fee',
                    tron: 'Network fee',
                },
                body: 'Fees are paid directly to validators for processing your transactions.',
                bodyRipple:
                    'Transaction fees are burned (permanently destroyed), not paid to validators.',
                bodyTron: 'The fee charged by the Tron network to process your transaction.',
                bodyTronAccountActivation:
                    'The fee charged by the Tron network to process your transaction. This also covers a 1 {networkDisplaySymbol} charge to activate an unused receiving address.',
                infoAccessibilityLabel: 'Network fee information',
            },
            custom: {
                addButton: 'Add custom fee',
                bottomSheet: {
                    currentBaseFeeEthereum: 'Current base fee: {baseFee}',
                    title: 'Custom fee',
                    minimumLabel: 'The minimum fee rate is {feePerUnit}',
                    label: {
                        feeRate: 'Fee rate',
                        gasLimit: 'Gas limit',
                        gasPrice: 'Gas price',
                        maxFeePerGas: 'Max fee per gas',
                        maxPriorityFeePerGas: 'Max priority fee per gas',
                    },
                    errors: {
                        feeLimit: {
                            low: 'Gas limit must be at least {minGasLimit}',
                            invalid: 'Enter a positive whole number.',
                            unavailable:
                                'Cannot validate the fee limit without a transaction estimate.',
                        },
                        decimals: 'Too many decimal places.',
                        feePerUnit: {
                            low: 'Fee is too low.',
                            high: 'Fee is too high.',
                        },
                        maxFeePerGas: {
                            lessThanPriority: "This fee can't be lower than the Max priority fee.",
                            outOfRange: 'Enter a max fee per gas between {minFee} and {maxFee}',
                        },
                        maxPriorityFee: {
                            min: 'Max priority fee must be at least {minPriorityFee}',
                            higherThanMaxFee: "This fee can't be higher than the Max fee per gas",
                        },
                    },
                    total: 'Total fee',
                    confirmButton: 'Confirm custom fee',
                },
                card: {
                    label: 'Custom',
                },
            },
            error: 'Insufficient balance for this fee.',
            amount: 'Amount',
            totalAmount: 'Total amount',
            tabs: {
                standard: 'Standard fee',
                custom: 'Custom fee',
            },
            tron: {
                feeLimit: 'Fee Limit (SUN)',
                feeLimitBelowRecommended: 'Fee limit must be at least {minFeeLimit}',
                useRecommended: 'Use recommended',
            },
            confirmButton: 'Confirm fee',
            submitButton: 'Review and sign',
        },
        review: {
            outputs: {
                addressLabel: 'Recipient address',
                amountLabel: 'Amount',
                destinationTagLabel: 'Destination tag',
                timeboundsLabel: 'TimeBounds',
                timeboundsNotSet: 'No restriction',
                destinationTagNotSet: "Memo/Destination tag isn't set",
                networkLabel: 'Network',
                networkTestnet: 'This transaction is on a testnet network',
                signingWithLabel: 'Signing with',
                contractLabel: 'Token address',
                swapContractLabel: 'Swap contract address',
                approveLabel: 'Approve',
                revokeLabel: 'Revoke',
                tokenApprovalLabel: 'Token approval',
                tokenRevocationLabel: 'Token revocation',
                tokenApprovalDescription: 'Review details to approve token spending.',
                tokenRevocationDescription: 'Review details to revoke token approval.',
                approveToLabel: 'Approve to',
                revokeApprovalFromLabel: 'Revoke approval from',
                amountAllowanceLabel: 'Amount allowance',
                chainLabel: 'Chain',
                tokenLabel: 'Token',
                feeLimitLabel: 'Fee Limit',
                feeLimitSummaryLabel: 'Summary',
                feeLabel: 'Fee',
                expectedFeeLabel: 'Expected fee',
                noteLabel: 'Note',
                transactionDataLabel: 'Data',
                opReturnLabel: 'Hexadecimal message (OP_RETURN)',
                transactionDataEmpty: 'No data',
                transactionDataShowMore: 'Show more',
                transactionDataShowLess: 'Show less',
                recipientProviderNameOutputLabel: 'Provider',
                tradedAssetsOutputLabel: 'My assets',
                tradedAssetsSendLabel: 'You send',
                tradedAssetsReceiveLabel: 'You receive',
                swapIntentLabel: 'Intent',
                swapIntentValue: 'Swap',
                cardanoFingerprintLabel: 'Fingerprint',
                cardanoTrezorAmountLabel: 'Trezor amount',
                summary: {
                    label: 'Total including fee',
                    totalAmount: 'Total amount',
                    amount: 'Amount',
                    fee: 'incl. Transaction fee',
                    maxFee: 'Maximum fee',
                },
                approveMaxAmount: 'Unlimited',
                noAccount: 'Account not found.',
                signSuccessMessage: "You're all set",
                recipientNameOutputLabel: 'Trading partner',
            },
            cancelAlert: {
                title: 'Cancel transaction?',
                continueButton: 'Continue editing',
            },
        },
        precomposedTransaction: {
            errors: {
                amountNotEnoughCurrencyFee:
                    'Insufficient {networkDisplaySymbol} to cover the current transaction fee',
                amountIsNotEnough: "You don't have enough funds.",
                amountIsTooLow: 'Amount is too low.',
                amountIsLessThanReserve: 'Recipient account requires minimum reserve to activate.',
                stakeNotEnoughFunds: 'Insufficient funds for staking.',
                stakeTxPreparationFailed:
                    'The transaction could not be prepared. Make sure the account is up to date and try again.',
                stakedBalanceChanged:
                    'Your staked balance has changed. Check the updated amount and try again.',
                solanaStakingFeeEstimateInvalid: 'The network fee estimate is invalid. Try again.',
                solanaStakingNothingToClaim:
                    'No SOL is currently available to claim. Your staking balance may have changed.',
                remainingBalanceLessThanRent:
                    'After sending this amount, your account will have SOL remaining lower than the rent.',
                amountNotEnoughCurrencyFeeWithEthAmount:
                    'Insufficient {networkDisplaySymbol} to cover the current transaction fee',
            },
        },
    },
    navigation: {
        tabs: {
            home: 'Home',
            accountsList: 'Accounts',
            earn: 'Earn',
            trade: 'Trade',
            settings: 'Settings',
            accounts: 'My assets',
        },
    },
    tradingAtoms: {
        error: {
            deviceOfflineTitle: 'Trading is not available offline',
            deviceOfflineDescription:
                'Trading requires an internet connection. Check your phone settings and try again.',
            serverOfflineTitle: "It's not you, it's us.",
            serverOfflineDescription: 'Something went wrong. Try again in a moment.',
            serverOfflineRetry: 'Try again',
            tradingTypeDisabledTitle: '{tradingType} disabled',
            portfolioTrackerTitle: 'Portfolio Tracker',
            portfolioTrackerDescription:
                'Sell & Swap are disabled. Connect your device to enable all features.',
            btcOnlyFirmwareTitle: 'Bitcoin-only firmware',
            btcOnlyFirmwareDescription:
                'Swapping is not available with Bitcoin-only firmware. Switch to universal firmware to enable.',
            notAvailableInCountryTitle: 'Trading is not yet available in your country',
            restrictedTitle: 'Trading is not available in your region',
        },
        providerLogo: 'Provider logo',
        quotesLoadingLabel: 'Searching for your best offer...',
        networkName: 'Network name',
    },
    tradingResidence: {
        locationSettings: {
            title: 'Trading is now available',
            description:
                'Swap and buy crypto directly on your phone.  Availability varies by location. Select your country to continue. Change this anytime in settings.',
            tradingAvailable: 'Trading is available',
            tradingUnavailable: "Trading isn't available",
            confirmButton: 'Confirm location',
            skipButton: 'Not now',
            countryOfResidence: 'Country of residence',
            countrySubdivision: 'State of residence',
            noCountryOfResidence: 'No country of residence selected',
            selectedCountryOfResidence: 'Selected country of residence',
            noCountrySubdivision: 'No state selected',
            selectedCountrySubdivision: 'Selected state',
            notSelected: 'Not selected',
            selectCountrySubdivisionButton: 'Select state',
            selectCountrySubdivisionLabel:
                'To see available offers, select your state of residence.',
        },
        countrySheet: {
            title: 'Country of residence',
            emptyTitle: 'Country not found',
            emptyDescription: 'Check the spelling or browse the list to select an option.',
            searchInputPlaceholder: 'Search country',
        },
        countrySubdivisionSheet: {
            title: 'State of residence',
            emptyTitle: 'State not found',
            emptyDescription: 'Check the spelling or select from the list.',
            searchInputPlaceholder: 'Search state',
        },
    },
    moduleDemoAccountQuestionnaire: {
        intro: {
            title: 'Help improve Trezor Suite',
            subtitle: 'Answer two quick questions to help us improve your experience.',
            note: "It's anonymous and takes less than a minute.",
            primaryCta: 'Sure, continue',
            secondaryCta: "I'm not interested",
        },
        reason: {
            title: 'What made you choose Trezor Suite?',
            options: {
                considering: "I'm considering a hardware wallet",
                ad: 'I saw an ad online',
                friend: 'A friend told me about Trezor',
            },
        },
        suiteAction: {
            title: 'What did you want to do in Trezor Suite?',
            options: {
                explore: 'I wanted to explore the app, its interactions, and its design.',
                transaction: 'I wanted to send and receive crypto.',
                hardwareWallet: 'I wanted to learn how a hardware wallet works with Trezor Suite.',
            },
        },
        noneOption: 'None of the above',
        success: {
            title: 'Thanks for your help.',
            subtitle:
                'Your responses will help us prepare the best mobile experience for users like you.',
            recommendationsHeading: 'You may also be interested in:',
            recommendations: {
                hardwareWallet: 'What is a hardware wallet?',
                trezorSecurity: 'What makes Trezor secure?',
                trezorSafe7: 'Introducing the new Trezor Safe 7',
            },
            backCta: 'Back to Dashboard',
        },
    },
    moduleClipboard: {
        copiedToClipboard: 'Copied to clipboard',
    },
    moduleStellarToken: {
        screenTitle: {
            activateToken: 'Activate token',
            deactivateToken: 'Deactivate token',
        },
        accountDetail: {
            deactivateToken: 'Deactivate token',
        },
        tokenSelection: {
            searchPlaceholder: 'Search token or address',
            activateManually: 'Activate token manually',
            noResults: 'No token found',
        },
        tokenDetail: {
            issuer: 'Issuer',
            issuerAddress: 'Issuer address',
            unknownIssuer: 'Unknown issuer',
        },
        networkFee: {
            token: 'Token',
            reserveInfo: 'This will increase your <link>reserved balance</link> by {reserve}.',
            reviewAndSign: 'Review & sign',
            activationFailed: 'Activation failed',
            activationFailedDescription: 'Failed to activate token. Try again.',
            unexpectedError: 'An unexpected error occurred. Try again.',
            insufficientBalance:
                'Insufficient funds. You need {required} but only have {available} available.',
        },
        manualInput: {
            title: 'Activate token manually',
            subtitle: 'To activate a token, enter its asset code and issuer address.',
            assetCode: 'Asset code',
            assetCodePlaceholder: 'e.g. SHX',
            assetCodeError: 'Invalid asset code. Enter 1-12 alphanumeric characters.',
            issuerAddressPlaceholder: 'e.g. GARDNV3Q...',
            issuerAddressError: 'Invalid issuer address. Enter a valid Stellar address.',
            contractIdUnknown:
                'Unrecognized contract ID. Enter the asset code and issuer address instead.',
        },
        deactivationFee: {
            warningText:
                'You cannot receive, send, or trade this token until you reactivate it. Deactivating returns the {reserve} reserve for use.',
            deactivationFailed: 'Deactivation Failed',
            deactivationFailedDescription: 'Failed to deactivate token. Try again.',
            cantDeactivateTitle: "You can't deactivate a token with a balance",
            cantDeactivateDescription:
                'You need to transfer or convert your balance to zero first. Try selling for XLM.',
        },
    },
    networks: {
        initialSetup: {
            title: 'Add your networks',
            subtitle: 'Enable networks to buy or receive assets. Change your selection anytime.',
            banner: 'Change your networks anytime in Settings.',
        },
    },
    moduleActivityCenter: {
        title: 'Activity',
        screenHeader: 'Activity Center',
        tabs: {
            notifications: 'Notifications',
            system: 'System',
            releaseNotes: 'Release notes',
        },
        releaseNotes: {
            version: 'Version',
            viewOnGithub: 'View on GitHub',
        },
        notifications: {
            empty: {
                title: 'No notifications',
                subtitle: "You'll see all important notifications here.",
            },
            sectionNew: '{count, plural, one {# Unread} other {# Unread}}',
            sectionRead: 'All read',
            txSent: 'Sent from {account}',
            txReceived: 'Received to {account}',
            txConfirmed: 'Transaction in {account} confirmed',
            txStaked: 'Staked from {account}',
            txUnstaked: 'Unstaked from {account}',
            txClaimed: 'Claimed from {account}',
            txYieldDeposit: 'Yield deposit from {account}',
            txYieldWithdraw: 'Yield withdrawal from {account}',
            txYieldClaim: 'Yield claim from {account}',
            txWithdrawn: 'Withdrawal from {account}',
            txVoted: 'Vote from {account}',
            rawTxSent: 'Sent from {account}',
            txRevoked: 'Revoked in {account}',
            txApproved: 'Approved in {account}',
            txWrap: 'Wrapped in {account}',
            txUnwrap: 'Unwrapped in {account}',
            txExchange: 'Traded in {account}',
        },
    },
    biometricsButton: 'Unlock with biometrics',
    search: {
        noResults: 'No results',
    },
    signAndVerify: {
        tabs: {
            sign: 'Sign',
            verify: 'Verify',
        },
        format: {
            label: 'Format',
            values: {
                trezor: 'Trezor (BIP-137)',
                electrum: 'Electrum',
                rawKey: 'Raw key',
                cose: 'COSE (CIP-30)',
            },
        },
        address: {
            label: 'Address',
            badges: {
                stake: 'Stake',
                fresh: 'Fresh',
                change: 'Change',
            },
        },
        message: {
            label: 'Message',
        },
        hex: {
            label: 'Hex',
            invalid: 'Not a valid hex',
        },
        signature: {
            label: 'Signature',
            placeholder: 'Generated after signing',
        },
        buttons: {
            sign: 'Sign',
            verify: 'Verify',
            clear: 'Clear',
        },
        results: {
            signed: 'Message signed',
            verified: 'Message verified',
            failed: 'Verification failed',
        },
    },
    referAFriend: {
        title: 'Refer-A-Friend',
        buttons: {
            joinProgram: 'Join program',
            leaveProgram: 'Leave program',
            viewDetails: 'View details',
            copyLink: 'Copy link',
            copyVoucherCode: 'Copy voucher code',
        },
        errors: {
            updateFailed: {
                title: "We couldn't update your rewards.",
                description: 'Showing your last saved details.',
            },
        },
        card: {
            title: 'Invite friends, earn rewards',
            subtitle: 'Get {rewardAmount} for each friend you invite.',
            description:
                'Your friends get {friendDiscountPercentage}% off their orders of {minimumOrderAmount} or more, and you get a {rewardAmount} voucher.',
            redemptionLimitReached:
                'You’ve reached the limit of {periodReferralLimit} referrals or {periodRewardAmountLimit} in rewards for the last {periodDurationMonths} months. Your link will work again on {periodResetsAt}. Until then, the {friendDiscountPercentage}% discount and rewards are paused.',
        },
        standardWalletRequired: {
            title: 'Switch to standard wallet',
            description: 'Switch to your standard wallet to see your referral link and rewards.',
        },
        voucherCard: {
            youGet: {
                label: 'You get',
                voucher: '{rewardAmount} voucher',
            },
            theyGet: {
                label: 'They get',
                discount: '{friendDiscountPercentage}% off',
                description:
                    'Your friends get {friendDiscountPercentage}% off their orders of {minimumOrderAmount} or more.',
            },
        },
        terms: 'By joining you agree to the <privacyPolicy>Privacy Policy</privacyPolicy>, the <programTerms>Refer-A-Friend Program Terms & Conditions</programTerms>, and the <generalTerms>General Terms of Use</generalTerms>.',
        differentWalletBackup: {
            title: "This Trezor isn't part of Refer-A-Friend yet.",
            description:
                'This Trezor is setup with a different wallet. Joining here creates a separate link with its own rewards.',
        },
        rewards: 'Your rewards',
        conditions: {
            title: 'Conditions',
            description:
                "Vouchers are available within {cardWaitingPeriodDays} days of your friend's confirmed order if they paid by card, or {otherWaitingPeriodDays} days for other payment methods.",
        },
        voucherList: {
            totalEarned: 'Total earned',
            vouchers: 'Vouchers',
            referrals: 'Referrals',
            label: 'Voucher #{ordinal}',
            statuses: {
                pending: 'Pending',
                available: 'Available',
                used: 'Used',
                canceled: 'Canceled',
                expired: 'Expired',
            },
            propertyLabels: {
                amount: 'Amount',
                availableIn: 'Available in',
                expirationDate: 'Expiration date',
                expiredOn: 'Expired on',
                code: 'Voucher code',
            },
            availableInDays: '{days} {days, plural, one {day} other {days}}',
            empty: {
                title: 'No rewards',
                subtitle: 'Your rewards will appear here',
            },
        },
        howItWorks: {
            title: 'How it works',
            getLink: {
                title: 'Get your link',
                description: 'Join the program and receive your unique referral link.',
            },
            inviteFriends: {
                title: 'Invite your friends',
                description: 'Share your link in a message, an email, or a post.',
            },
            spendOnEshop: {
                title: 'Spend on the Trezor Shop',
                description: 'Earn {rewardAmount} vouchers to spend on Trezor products.',
            },
        },
        faq: {
            title: 'Frequently asked questions',
            whatIsRaf: {
                question: 'What is the Refer-A-Friend program?',
                answer: 'The Refer-A-Friend program lets you earn {rewardAmount} vouchers by inviting friends to purchase products on the Trezor Shop. When your friend places an order of {minimumOrderAmount} or more using your referral link, they get {friendDiscountPercentage}% off and you can find a {rewardAmount} reward here in Suite. You can refer up to {periodReferralLimit} friends per year, earning up to {periodRewardAmountLimit} in rewards.',
            },
            howToJoin: {
                question: 'How do I join?',
                answer: 'Simply accept the terms and conditions above and click "Join Program." You\'ll immediately receive your unique referral link that you can share with friends.',
            },
            limits: {
                question: 'Is there a limit to how many friends I can refer?',
                answer: 'You can make up to {periodReferralLimit} referrals and earn up to {periodRewardAmountLimit} in Trezor Shop vouchers within a 12-month period. Every order placed using your link counts, even if it’s later canceled or returned. Once you reach either limit, your friends won’t get {friendDiscountPercentage}% off and you won’t earn rewards until the date shown on this page.',
            },
            pendingReward: {
                question: 'Why is my reward pending?',
                answer: 'Your reward stays pending for {cardWaitingPeriodDays} days after your friend pays by card, or {otherWaitingPeriodDays} days if they use another payment method. This waiting period allows time for returns and cancellations. Once it ends, your voucher becomes available in Trezor Suite.',
            },
            howToUse: {
                question: 'How can I use my {rewardAmount} reward?',
                answer: 'Rewards are emailed as voucher codes redeemable at checkout on trezor.io. Add items to your cart, paste the voucher code, and the discount applies automatically. You can use multiple voucher codes on a single order.',
            },
            otherPromotions: {
                question:
                    'Can my friend combine the {friendDiscountPercentage}% with other promotions?',
                answer: 'No. The {friendDiscountPercentage}% discount your friend receives from this program cannot be combined with other promotions or discount codes.',
            },
            notWorking: {
                question: "My reward isn't working - what should I do?",
                answer: "Check for typos and enter the code exactly as received. Ensure you haven't exceeded the {periodReferralLimit}-referral limit. If using multiple codes, make sure they're all {rewardAmount} rewards from this program. If the issue persists, contact Trezor Support.",
            },
            oldRaf: {
                question: 'I was in the old Refer-A-Friend program - what should I do?',
                answer: 'Join again here to get a new referral link. Vouchers from the old program still work at checkout until 4th January 2028.',
            },
            multipleDevices: {
                question: 'I have more than one Trezor. How does Refer-A-Friend work?',
                answer: 'Your referral link and rewards belong to your wallet, not to the Trezor device. Trezors that hold the same wallet show the same link and rewards. A Trezor with a different wallet has its own link and rewards, and you join with that Trezor connected. If you recover your wallet on a new Trezor, your link and rewards stay with you. Trezor will never ask for your wallet backup to join the program or to get your rewards.',
            },
            howToLeave: {
                question: 'How do I leave the program?',
                answer: 'If you would like to leave the Refer-A-Friend program <leaveProgram>click here</leaveProgram>.',
            },
        },
        leaveProgram: {
            title: 'Leave Refer-A-Friend',
            description:
                "Your referral link will stop working and you'll lose any pending rewards. Your existing vouchers will still work at checkout until they expire, but they won't appear in Trezor Suite.",
            warning: 'Make a copy of your voucher codes before you leave.',
        },
    },
};
