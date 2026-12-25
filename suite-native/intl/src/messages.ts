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
            getTrezorCta: {
                title: "Don't have a Trezor yet?",
                button: 'Get Trezor',
            },
            onboardingFeedbackBanner: {
                title: 'Help us improve',
                subtitle: 'Tell us about your Trezor setup experience.',
                button: 'Take the survey',
            },
            demoAccountQuestionnaire: {
                title: "Don't have a Trezor yet?",
                description: 'Help us shape a better experience for you.',
                button: "I don't have a Trezor",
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
        graphIgnoredNetworks:
            "{networksString} and all related tokens are included in your portfolio balance, but aren't currently supported in the graph.",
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
        rediscoveryNeeded: 'Reconnect your Trezor to load all assets.',
        dashboard: {
            discoveryProgress: {
                loading: 'Loading...',
                stillWorking: 'Loading balances...',
            },
        },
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
                singular: "We've found {count} {coin} accounts",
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
            content: 'Check device integrity',
            info: {
                item1: 'Confirms the secure hardware in your device is genuine.',
                item2: "When your Trezor passes, you're set.",
                letsDoItButton: 'Start check',
            },
            success: {
                title: 'Device authenticity confirmed',
                subtitle: 'Your {deviceName} is genuine and safe to use.',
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
                    description: 'All data on your Trezor will be erased. This can’t be undone.',
                },
                walletBackup: {
                    title: 'Wallet backup',
                    description:
                        'Make sure you have your wallet backup. You cannot recover your assets without it.',
                },
            },
            loadingSuccessScreen: {
                wipedTitle: 'Trezor wiped',
                factoryResetTitle: 'Trezor reset',
            },
            factoryResetScreen: {
                title: 'Factory reset',
                description: 'This will erase all data on your Trezor. Proceed with caution.',
            },
        },
        firmware: {
            title: 'Firmware',
            subtitle: 'Firmware is your Trezor’s operating system.',
            updateFirmwareButton: 'Update firmware',
            noBackupAlert: {
                title: 'Proceed without backup?',
                description:
                    'If a firmware update fails, you’ll need your wallet backup to restore access. Check your wallet backup first.',
                primaryButton: 'No, create wallet backup',
                secondaryButton: 'Yes, update firmware',
            },
        },
    },
    moduleReceive: {
        receiveTitle: 'Receive',
        receiveDescription: '{assetName} on {networkName}',
        screenTitle: '{coinSymbol} receive address',
        deviceCancelError: 'Address confirmation canceled.',
        destinationTag:
            'If your online exchange asks for a memo/destination tag to send {coinSymbol} to Trezor, enter any number. Trezor does not require one. <link>Learn more</link>',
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
                'If the token uses a network supported by Trezor Suite, you can receive it with that network account.',
            noAccounts: 'Check spelling or enable more networks to expand your search.',
            viewAccounts: 'View accounts',
            placeholders: {
                assets: 'Search by name or symbol',
                accounts: 'Search accounts',
            },
        },
        discovery: {
            title: 'Preparing your accounts',
            subtitle: 'Enabling {networkName} and checking your accounts.',
        },
        receiveAddressCard: {
            alert: {
                longCardanoAddress:
                    'This Cardano (ADA) address is too long for your Trezor’s screen. Scroll both screens to confirm.',
                sharedAssetsAndTokens:
                    'The receive address is the same for all assets and tokens in this account.',
                token: 'Your receive address is your {networkName} address',
                success: 'Receive address confirmed on Trezor.',
            },
            unverifiedWarning: {
                portfolioTracker: {
                    title: 'receive address',
                    subtitle: 'Connect Trezor to verify the receive address.',
                },
                viewOnly: {
                    title: 'Verify the receive address on your Trezor',
                    subtitle: 'To prevent phishing, verify the receive address on your Trezor.',
                },
            },
            viewOnlyWarning: {
                title: 'Receive address can’t be verified',
                description: 'Connect Trezor to confirm the receive address.',
                primaryButton: 'Continue without verifying',
                secondaryButton: 'Back',
            },
            deviceHint: {
                description: 'Check this receive address matches your Trezor’s address exactly.',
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
            copyAddress: 'Copy address',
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
            subtitle: 'Verify before receiving.',
            steps: {
                pasteAddress: 'Paste address into the exchange or app for your funds.',
                verifyAddress: 'Verify the pasted address against your Trezor for maximum safety.',
            },
            buttons: {
                verifyOnTrezor: 'Verify on Trezor',
                skipVerification: 'Skip verification',
            },
        },
        addressSharedBottomSheet: {
            title: 'Verify the shared address',
            subtitle: 'Check the shared address against your Trezor for safety.',
        },
        addressVerificationScreen: {
            pastedTitle: 'Compare pasted address against your Trezor',
            sharedTitle: 'Compare shared address against your Trezor',
            verifiedTitle: 'Check the address on your Trezor',
        },
        bottomSheets: {
            addressMismatch: {
                title: 'Address doesn’t match?',
                description: 'App’s receive address must match your Trezor device’s.',
                remember: 'Keep in mind:',
                trustDevice: 'Always trust your Trezor’s screen. Your mobile can be hacked.',
                contactSupport: 'For security concerns, contact Trezor Support.',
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
                'Don’t reuse this address. It lowers your privacy. <link>Learn more.</link>',
        },
    },
    moduleSettings: {
        getTrezorCta: {
            title: 'No Trezor yet?',
            subtitle:
                'Secure your crypto offline and unlock its potential with Trezor hardware wallets.',
            bullets: {
                security: '100% open-source code and design',
                app: 'Secure crypto app for mobile and desktop',
                setup: 'Easy setup & simple recovery',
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
                    subtitle: 'Get troubleshooting tips and FAQs',
                },
                trading: {
                    titleInactive: 'Enable trading',
                    subtitleInactive: 'Confirm your residence country',
                    title: 'Trading',
                    subtitle: 'Country of residence',
                    subtitleExport: 'Export trade history',
                    subtitleResidenceAndExport: 'Country of residence, export history',
                },
            },
            features: {
                title: 'Features',
                devUtils: {
                    title: 'DEV utils',
                    subtitle: 'For developers and internal testing only.',
                },
                ejectWallets: {
                    title: 'Eject wallets',
                    subtitle: 'Hide wallets when you disconnect your Trezor',
                },
                networks: {
                    title: 'Networks',
                    subtitle: 'Enable networks to receive assets',
                },
                suiteSync: {
                    title: 'Suite Sync',
                    subtitle: 'Sync data across devices',
                    screenSubtitle: 'Name wallets, personalize accounts, and label transactions.',
                    toggleDescription:
                        'Keeps your data up-to-date on all devices. Data stays local and only syncs with approved devices.',
                    relayUrl: {
                        serverType: {
                            label: 'Server',
                            default: 'Trezor (default)',
                            custom: 'Custom',
                        },
                        customUrlInput: {
                            label: 'Custom server URL',
                            required: 'Required field',
                            invalidUrl: 'Enter valid URL',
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
                        'Securely share your firmware, Trezor Suite version, and hardware wallet model with Trezor Support for faster help. Balances and account info are never shared.',
                    primaryButton: 'Contact Trezor Support',
                },
            },
            bluetoothEnabled: {
                android: {
                    '3': {
                        answer: {
                            subtitle:
                                'If you can’t connect Trezor with your mobile device, try these:',
                            cabled: {
                                title: 'For cabled connections:',
                            },
                            wireless: {
                                '0': 'Keep devices close together',
                                '1': 'Verify Bluetooth is enabled on both devices',
                                '2': 'Remove old Trezor Bluetooth connections',
                                '3': 'Restart your device(s)',
                                '4': 'Toggle Bluetooth off/on on your mobile',
                                '5': 'Forget and re-pair devices',
                                '6': 'Update Trezor firmware and mobile OS',
                                title: 'For wireless connections:',
                            },
                            footer: 'Still stuck? Contact <link>Trezor Support</link>.',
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
                        question: 'Can I connect my Trezor to Trezor Suite on mobile?',
                        answer: 'Yes, you can connect Trezor Safe 7 and manage your crypto. The app is a companion to desktop Trezor Suite. More features are coming as it becomes standalone.',
                    },
                    '1': {
                        question: 'Portfolio Tracker vs. Connected Trezor—what’s different?',
                        answer: 'Portfolio Tracker lets you monitor account balances without connecting Trezor. Sync your asset addresses and track crypto on the go—even across wallets or devices. Connecting Trezor lets you manage funds protected by your device, verify receive addresses, and view balances and transactions.',
                    },
                    '2': {
                        question: 'What are public keys (XPUB) and receive addresses?',
                        answer: 'An XPUB is a master public key for hierarchical deterministic wallets, creating multiple child keys and receive addresses for privacy. Ethereum uses a single static address. Only share your Ethereum address—not your private key.',
                    },
                    '3': {
                        question: 'My Trezor can’t connect',
                        answer: {
                            '0': 'Keep devices close together',
                            '1': 'Verify Bluetooth is enabled on both devices',
                            '2': 'Remove old Trezor Bluetooth connections',
                            '3': 'Restart your device(s)',
                            '4': 'Toggle Bluetooth off/on on your mobile',
                            '5': 'Forget and re-pair devices',
                            '6': 'Update Trezor firmware and mobile OS',
                            subtitle: 'If you can’t connect Trezor to your phone, try these:',
                            footer: 'Still having trouble? Contact <link>Trezor Support</link>.',
                        },
                    },
                    '4': {
                        question:
                            'Which firmware versions are supported by Trezor Suite on mobile?',
                        answer: 'Trezor Safe 7: all versions',
                    },
                    '5': {
                        question: 'Why can’t I find my asset?',
                        answer: 'Trezor Suite on mobile supports limited cryptocurrencies. If your asset isn’t listed, it may not be compatible yet. Trezor adds new asset support frequently—check back soon.',
                    },
                    '6': {
                        question: 'What does the graph display?',
                        answer: 'The graph shows your portfolio asset price changes for a selected period. Change the range at the bottom of the graph.',
                    },
                    '7': {
                        question: 'What is the auto-eject wallets feature?',
                        answer: 'Auto-eject wallets hides all wallets if Trezor disconnects.\nIf off, you can still view balances and history without Trezor. To move funds or confirm transactions, Trezor must be connected.',
                    },
                },
            },
            usbEnabled: {
                '0': {
                    question: 'Can I connect my Trezor to Trezor Suite?',
                    answer: 'Yes, all Trezors work with Android. Trezor Safe 7 also works with iOS via Bluetooth. The mobile app is continuously improved to manage your {coinLabel} funds.',
                },
                '1': {
                    question: 'Portfolio Tracker vs. Connected Trezor—what’s different?',
                    answer: 'Portfolio Tracker lets you track balances without connecting Trezor. Sync addresses from many wallets or Trezors for a unified portfolio. Connecting a Trezor lets you manage device funds, verify receive addresses, and view balances and transactions.',
                },
                '2': {
                    question: 'What is a public key (XPUB) or receive address?',
                    answer: 'An XPUB is a master public key for hierarchical wallets, creating multiple child keys and receive addresses for privacy. Ethereum uses one address for all transactions. Share your Ethereum address, not the private key.',
                },
                '3': {
                    question: 'My Trezor can’t connect',
                    answer: {
                        '0': 'Reconnect Trezor',
                        '1': 'Use a different USB data cable',
                        '2': 'Try another mobile device',
                        '3': 'Enable Suite connection via your phone’s system prompt',
                    },
                },
                '4': {
                    question: 'Which firmware versions are supported by Trezor Suite on mobile?',
                    answer: {
                        '0': 'Trezor Model One: version 1.12.1 and newer',
                        '1': 'Trezor Model T: version 2.6.3 and newer',
                        '2': 'Trezor Safe 3: version 2.6.3 and newer',
                        '3': 'Trezor Safe 5: version 2.7.2 and newer',
                    },
                },
                '5': {
                    question: 'Why can’t I find my asset?',
                    answer: 'Trezor Suite supports limited cryptocurrencies. If missing, your asset may not be supported yet. Trezor adds new assets regularly—check back.',
                },
                '6': {
                    question: 'What does the graph display?',
                    answer: 'Trezor Suite graph shows synced asset price history over chosen time. Adjust by picking a range at graph’s bottom.',
                },
                '7': {
                    question: 'What is the “Eject wallets” feature?',
                    answer: 'Auto-eject wallets hides all wallets if Trezor disconnects.\nIf off, view balances and history without Trezor. To move funds or confirm transactions, connect your device.',
                },
            },
            trading: {
                question: 'What trading features are available?',
                answer: 'Connect Trezor to trade in Trezor Suite mobile. Learn more on the <link>Trezor Knowledge Base</link>.',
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
            text: 'Manage assets securely with Trezor Suite. Buy, sell, send, receive, swap assets, or earn via staking and DeFi yield. Track balances anytime—even if Trezor is disconnected.',
            followUs: 'Follow us',
            lastCommitHash: 'Last commit hash: {lastCommitHash}',
            body: 'Manage assets securely with Trezor Suite. Buy, sell, send, receive, swap assets, or earn by staking and stablecoin yield. Track balances anytime—even without Trezor connected.',
        },
        privacyAndSecurity: {
            title: 'Privacy & security',
            analyticsSwitch: {
                title: 'Usage data',
                subtitle:
                    'All collected data is anonymous and only used to improve the Trezor ecosystem.',
            },
            biometrics: {
                title: 'Biometric authentication',
                subtitle: 'Unlock Trezor Suite with face or fingerprint.',
            },
            discreetMode: 'Discreet mode',
        },
        networks: {
            title: 'Networks',
            subtitle:
                'Enable networks for buying and receiving assets. Disable unused networks for better speed.',
        },
        networkBackends: {
            title: '{networkName} backend',
            description: 'Connect to a custom backend for more privacy.',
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
                    clearnet: 'Can’t connect to the server. Check address and connection.',
                    tor: 'Can’t connect. Check address and make sure Orbot is running.',
                },
                chainMismatch:
                    'This server is for another network. Expected chain ID {expected}, got {actual}.',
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
                description: 'Unsaved changes will be lost.',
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
                    'Failed to connect to backend. Check internet, verify custom backend, reconnect device, and make sure {networkName} is enabled in Settings.',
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
                invalidFormat: 'Server address format isn’t valid.',
                unableToConnect: {
                    clearnet: 'Unable to connect. Check address and connection.',
                    tor: 'Can’t connect. Check address and make sure Orbot is running.',
                },
            },
        },
        coinEnabling: {
            unsupportedSubtitle: 'Not supported on this device',
            labels: {
                testnets: 'Testnet networks',
                tokens: 'Including tokens',
                tokensAndStaking: 'Including tokens and staking',
                more: '+more',
            },
            toasts: {
                coinEnabled: 'Connect your Trezor to load {coin}',
            },
            oneNetworkSymbolAlert: {
                title: 'You need to keep at least 1 network enabled at all times.',
                description: "Otherwise the app won't show you anything.",
            },
            bottomNote: 'Can’t find it? Make sure the token uses a listed network.',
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
                    "Balances shown when Trezor disconnects. Enable auto-eject to hide them. Assets can't be moved without Trezor.",
                switch: {
                    title: 'Auto-eject wallets',
                    description: 'Eject all wallets when you disconnect your Trezor.',
                    alert: {
                        disconnectedTrezorTitle: 'Enable auto-eject to hide balances',
                        connectedTrezorTitle:
                            'Enable auto-eject to hide balances when you disconnect Trezor',
                        primaryButtonTitle: 'Enable auto-eject',
                        titleNoConnectedTrezor: 'Enable auto-eject to hide balances',
                        titleConnectedTrezor: 'when you disconnect your Trezor',
                    },
                },
                toast: {
                    walletsEjected: 'Wallets ejected',
                    walletEjected: 'Wallet ejected',
                    walletsWillBeEjected: 'Wallets auto-eject when Trezor disconnects',
                },
                alert: {
                    title: 'Balances remain visible when Trezor is disconnected',
                    subtitle:
                        'You can eject wallets anytime. Assets can’t be moved without Trezor.',
                    primaryButtonTitle: 'Got it',
                    secondaryButtonTitle: 'Auto-eject wallets',
                    successToast: 'Wallets auto-eject when Trezor disconnects',
                },
            },
        },
        trading: {
            residence: 'Country of residence',
        },
        security: {
            title: 'Security',
            mevProtection: {
                title: 'MEV protection',
                subtitle: 'Stay safe and secure fair prices by blocking transaction interference.',
            },
            dustPhishing: {
                title: 'Dust phishing protection',
                subtitle: 'Hide suspicious micro transactions in your history.',
                enableProtection: 'Enable protection',
                dustThresholdTitle: 'Dust phishing threshold',
                dustThresholdDescription: 'Transactions under this value are hidden as suspicious.',
                save: 'Save',
                placeholder: 'Enter dust threshold in USD',
                errors: {
                    empty: 'Dust threshold required',
                    number: 'Enter a valid number',
                    positive: 'Dust threshold must be positive',
                },
            },
        },
        advanced: {
            title: 'Advanced',
            authenticityChecks: {
                buttonTurnOff: 'Turn off',
                buttonTurnOn: 'Turn on',
                buttonLearnMore: 'Learn more',
                toastOn: 'Device authenticity check enabled',
                toastOff: 'Device authenticity check disabled',
                turnOff: {
                    content: 'This protects your security.',
                    item1: 'Continue only if Trezor passed this check before',
                    item1Explanation: 'Using an unverified device may cause loss of funds.',
                    item2: 'Continue only if you know the risks and have a valid reason',
                    item2Explanation: 'If uncertain, contact Trezor Support for help.',
                    acknowledgement: 'I’ve read and understood the warnings above.',
                    acknowledgementNote: 'Trezor Support will never ask you to turn this off.',
                },
                firmware: {
                    title: 'Firmware authenticity check',
                    subtitle:
                        'Checks that your Trezor firmware is genuine before use in Trezor Suite.',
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
                    'Reserve a small amount of native token to cover extra network fees when you send, swap, or sell assets.',
            },
            addressDisplay: {
                title: 'Spaced address formatting',
                subtitle:
                    'Add spaces for easier address reading. When off, addresses show as one string.',
            },
            bitcoinBackends: {
                title: 'Bitcoin backend',
                description: 'Connect to a custom backend server for more privacy.',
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
                    invalidFormat: 'Invalid format. Use this format: host:port:[t|s].',
                    unableToConnect: {
                        clearnet: 'Unable to connect to server. Check the address and connection.',
                        tor: 'Can’t connect to server. Check address and make sure Orbot is running.',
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
                        'Backend server connection failed. Check your internet, custom backend address, reconnect device, and ensure Bitcoin is enabled in Settings.',
                },
                subtitle: 'Manage backend connections',
            },
            testnets: {
                title: 'Testnet networks',
                description:
                    'Send and receive transactions on testnet networks. These assets are for testing only and have no value.',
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
            experimentalFeatures: {
                suiteSync: {
                    title: 'Suite Sync',
                },
            },
        },
        experimental: {
            title: 'Experimental',
            subtitle: 'For experienced users only. Use at your own risk.',
            slip24: {
                title: 'SLIP-24 (clear signing)',
                description:
                    'View transaction details on your Trezor in a human-readable format before confirming.',
                unavailableAlert: {
                    title: 'SLIP-24 is temporarily unavailable',
                },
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
                    'Enabling includes sensitive data like balance, transaction IDs, device labels/ID, and public addresses in the app log. If unrelated, keep disabled.',
            },
            exportButton: 'Export to file',
        },
        availableOn: 'Available on {supportedNetworks}.',
        notSupported: 'Not supported on this Trezor device.',
    },
    moduleOnboarding: {
        welcomeScreen: {
            subtitle: 'Take control.',
            button: 'Get started',
        },
        analyticsConsentScreen: {
            title: 'Better—with you.',
            subtitle: 'Help improve your experience by allowing anonymous data collection.',
            bulletPoints: {
                privacy: {
                    title: 'Your data is private',
                    description:
                        'We don’t collect sensitive personal data like balances, transactions, or details.',
                },
                dataCollection: {
                    title: 'What we collect',
                    description:
                        'We collect app performance, interactions, and technical data to improve your experience.',
                },
            },
            helpSwitchTitle: 'Help us anonymously',
            learnMoreButton: 'More about privacy',
        },
        biometricsScreen: {
            title: 'Biometric authentication',
            description: 'Enable biometrics to secure app access.',
            button: {
                notNow: 'Not now',
            },
        },
    },
    moduleDeviceOnboarding: {
        createPinScreen: {
            title: 'Set a PIN for your Trezor',
            subtitle: 'Use your PIN to unlock Trezor when connecting it to phone or computer.',
            cancelAlert: {
                title: 'Cancel PIN setup?',
                description: 'We strongly recommend setting a PIN to prevent unauthorized use.',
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
                        'Store your wallet backup in a secure, private place. Never share or store it digitally.',
                    callout: 'Can upgrade to Multi-share Backup',
                    submitButton: 'Continue with Single-share Backup',
                },
                'shamir-advanced': {
                    title: 'Multi-share Backup',
                    description: 'For experienced users',
                    time: '~10 minutes <bold>per share</bold>',
                    format: '2–16 shares (20 words each). Select how many shares to recover your assets.',
                    storage:
                        'Store shares separately in secure places or give to trusted people. Never store all shares together or digitally.',
                    callout: 'Extra caution required',
                    submitButton: 'Continue with Multi-share Backup',
                    alertButtonLabel: 'Learn more',
                },
                '12-words': {
                    title: '12-word backup',
                    description: 'Legacy backup type',
                    format: 'Generates a <bold>single set of 12 words</bold> to restore access.',
                    storage:
                        'Store your wallet backup in a secure, private place. Never share or store it digitally.',
                    callout: 'Can’t upgrade to Multi-share Backup.',
                    submitButton: 'Continue with 12-word backup',
                },
                '24-words': {
                    title: '24-word backup',
                    description: 'Legacy backup type',
                    format: 'Generates a <bold>single set of 24 words</bold> to restore access.',
                    storage:
                        'Store your wallet backup in a secure, private place. Never share or store it digitally.',
                    callout: 'Can’t upgrade to Single-share Backup.',
                    submitButton: 'Continue with 24-word backup',
                },
            },
        },
        uninitializedDeviceLandingScreen: {
            noFirmware: {
                title: 'Now it’s just you\nand your {coinLabel}',
                button: 'Get started',
            },
            firmware: {
                title: 'Have you used this Trezor before?',
                subtitle:
                    'Firmware already installed. Continue only if you’ve used this Trezor before.',
                button: 'Yes, I have',
                noButton: 'No, I haven’t',
            },
            lookDifferentLabel: 'My device looks different',
        },
        suspiciousDeviceScreen: {
            title: 'Let’s play it safe',
            subtitle:
                'Your Trezor’s security is our priority. Contact Trezor Support before using it—they’ll guide you.',
            bullet1: 'Disconnect your device from your phone.',
            bullet2: 'Don’t use or send funds to this device.',
            bullet3: 'Click below and use Chat on Trezor Support page.',
            contactSupportButton: 'Contact Trezor Support',
        },
        securityCheckScreen: {
            title: 'Security check',
            subtitle: 'We need to confirm your device is safe.',
            trustedSource: {
                header: 'Trusted source',
                description:
                    'Device bought from official Trezor Shop or <link>trusted reseller</link>.',
            },
            plasticWrap: {
                header: 'Plastic wrap',
                description: 'Clear plastic wrap around box had Trezor logo printed.',
            },
            packaging: {
                header: 'Packaging',
                description: 'Package was sealed and intact, no tampering signs before unboxing.',
            },
            securitySeal: {
                header: 'Holographic seal',
                description: '<link>Holographic seal</link> was intact when I unboxed.',
                modal: {
                    alertBox: 'This Trezor model had two valid holographic seals.',
                    title: 'Check the holographic seal',
                    paragraph1:
                        'Check that the device’s holographic seal was intact when unboxed: no peeling, scratches, or damage.',
                    paragraph2: 'Proceed only if the seal was intact and undamaged.',
                },
            },
            declineButton: 'I’m not sure',
            step1: {
                header: 'Trusted source',
                description:
                    'Device bought from official Trezor Shop or <link>trusted reseller</link>.',
            },
            step2: {
                header: 'Holographic seal',
                description: '<link>Holographic seal</link> was intact when unboxed.',
                modal: {
                    alertBox: 'This Trezor model had two valid holographic seals.',
                    title: 'Check the holographic seal',
                    paragraph1: 'Ensure device seal was intact when unboxed—no damage or peeling.',
                    paragraph2: 'Proceed only if the seal was intact and undamaged.',
                },
            },
            step3: {
                header: 'Packaging',
                description: 'Package was sealed and intact, no tampering signs before unboxing.',
            },
        },
        deviceAuthenticitySuccessScreen: {
            title: 'Your Trezor is genuine',
            subtitle: 'Your Trezor is verified and safe.',
        },
        deviceTutorialScreen: {
            title: 'Continue with a short device tutorial',
            actionLabel: 'Skip',
        },
        createOrRecoverCrossroadsScreen: {
            create: {
                title: 'Create a new wallet',
                subtitle: 'Open a new wallet and secure assets with a unique wallet backup.',
                button: 'Get started',
            },
            recover: {
                title: 'Recover access to assets',
                subtitle:
                    'Recover assets if your previous hardware wallet was lost, stolen, or damaged using a new Trezor.',
                button: 'Recover',
            },
        },
        createWalletLoadingScreen: {
            title: 'Protect your assets with a wallet backup',
        },
        walletBackupTutorialScreen: {
            step1: {
                callout: 'What’s a wallet backup?',
                title: 'A wallet backup is a word list that recovers access to assets',
                description: 'You’ll be prompted to write this down soon.',
            },
            step2: {
                callout: 'When do you need your wallet backup?',
                title: 'You’ll need it if your Trezor is...',
                risks: {
                    stolen: 'Stolen',
                    lost: 'Lost',
                    damaged: 'Damaged',
                },
            },
            step3: {
                callout: 'How is a wallet backup different from your Trezor?',
                title: 'Each has its own role',
                section1: {
                    title: 'Trezor',
                    description: 'Confirms transactions',
                    bullet1: 'Manage assets with Trezor Suite app.',
                    bullet2: 'Secures access to assets.',
                },
                section2: {
                    title: 'Wallet backup',
                    description: 'Restores access to assets',
                    bullet1: 'Use wallet backup to recover assets if something happens to Trezor.',
                },
            },
            step4: {
                callout: 'Your wallet backup is absolutely essential',
                title: 'Always protect your wallet backup',
                description: 'No one can restore it—not even Trezor Support.',
            },
            step5: {
                callout: 'Select how to restore access to assets',
                title: 'Wallet backup type',
                moreOptionsButton: 'More options',
                backupOptions: {
                    'shamir-single': {
                        title: 'Single-share Backup',
                        description: 'Creates a single 20-word share to restore access to assets.',
                        callout: 'Recommended for your Trezor',
                    },
                    'shamir-advanced': {
                        title: 'Multi-share Backup',
                        description: 'Creates multiple 20-word shares to restore access to assets.',
                        callout: 'For experienced users',
                        calloutActionLabel: 'Learn',
                    },
                    '12-words': {
                        title: '12-word backup',
                        description: 'Creates a single 12-word list to restore access to assets.',
                    },
                    '24-words': {
                        title: '24-word backup',
                        description: 'Creates a single 24-word list to restore access to assets.',
                    },
                },
            },
            step6: {
                callout: 'Let’s start off right',
                title: 'Prepare before making your wallet backup',
                instruction1: 'Get a pen and wallet backup card',
                instruction2: {
                    single: 'Allow around 10 minutes to finish',
                    multiple: 'Allow about 10 minutes per share',
                },
                instruction3: 'Be in a safe, private space',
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
                step1: 'If your Trezor is lost, stolen, damaged, or you upgrade:',
                step2: 'Get a new Trezor',
                step3: 'Enter wallet backup',
                step4: 'Regain access to your assets',
            },
            step2: {
                callout: 'Securing your wallet backup',
                title: 'Never store your wallet\nbackup anywhere digital',
            },
            step3: {
                callout: 'Storing your wallet backup',
                title: 'Keep your wallet backup in a secure, private place',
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
                    'A wallet from an exchange or other hardware may not have the same security as Trezor. <link>Learn more</link>',
            },
            callout: 'Recover assets',
            title: 'Get your wallet backup',
            description:
                'Your wallet backup is one or more lists of words you wrote down when you first set up your previous hardware wallet.',
            secondaryButton: 'I don’t have a wallet backup',
            bottomSheet: {
                title: 'I don’t have a wallet backup',
                card1: {
                    title: "Can't find your wallet backup?",
                    paragraph1: 'Check everywhere you may have stored it—drawers, safes, books.',
                    cta: 'Learn more',
                },
                card2: {
                    title: 'Want to access your exchange account?',
                    paragraph1:
                        'You can’t recover your exchange account on Trezor, but you can always transfer assets to it.',
                    paragraph2: 'To transfer:',
                    bullets: {
                        '1': 'Set up your Trezor',
                        '2': 'Generate a receive address',
                        '3': 'Use the receive address to transfer assets from the exchange account to Trezor',
                    },
                    cta: 'Set up my new Trezor',
                },
            },
            walletEntropyInfo: {
                title: 'How Trezor generates your wallet',
                bullet1:
                    'Your wallet’s security comes from initial randomness—entropy—used for private keys and wallet backup. The stronger this is, the harder your wallet is to guess.',
                bullet2:
                    'Trezor uses independent randomness sources for strong entropy, making private keys unpredictable. You’re safe even if one source is compromised.',
                bullet3:
                    'Weak entropy lets attackers recreate ‘random’ numbers, generate private keys, and steal funds.',
                bullet4:
                    'If unsure about your backup’s security, create a new wallet with Trezor and transfer your funds.',
            },
        },
        walletRecoveryRecapScreen: {
            step1: {
                callout: 'Keep your wallet backup safe',
                title: 'Return your wallet backup to a secure, private place',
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
                wipe: 'Wipe device to continue. This erases all device data.',
                contact: 'If you have assets for this device, contact Trezor Support now.',
            },
            primaryButton: 'Wipe device',
            secondaryButton: 'Contact Trezor Support',
            alert: {
                title: 'Erase all data?',
                description:
                    'No assets should be linked. Wiping deletes all data and cannot be undone.',
                primaryButton: 'Wipe device',
                secondaryButton: 'Contact Trezor Support',
            },
        },
        congratulationsScreen: {
            title: "You're all set",
            subtitle: 'Your {deviceName} is set up and ready.',
            continueButton: 'Go to Dashboard',
        },
        deviceDisconnectedAlert: {
            title: 'Trezor disconnected',
            description: 'Connect your Trezor to start again.',
            reconnectButton: 'Reconnect Trezor',
        },
        cancelOnboardingAlert: {
            title: 'Cancel Trezor setup?',
            description: 'Start again anytime.',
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
                    'Proceed with caution. Transaction may include hidden or unrecognized tokens.',
                emptyTitle: 'No hidden tokens',
            },
            defiTokensSection: {
                emptyTitle: 'No DeFi tokens',
            },
        },
        tokenSettings: {
            contractAddress: 'Contract address',
            hideToken: 'Hide token',
            showToken: 'Show token',
            network: 'Network',
            balance: 'Balance',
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
                    'Your assets are safe. Re-import anytime with your public key (XPUB) or receive address.',
                primaryButton: 'Remove asset',
            },
        },
        accountDetailContentScreen: {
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
            assetPrice: 'Asset price',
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
                    'Proceed with caution. Transaction may include hidden or unrecognized tokens.',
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
                    'This token represents your vault position. It grows as yield accrues.',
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
                    footerApyApr: 'APY and APR may change over time.',
                    footer: 'APY may change.',
                    apyLabel: '{apy} APY',
                },
                infoText: 'This token represents your deposit and all stablecoin yield rewards.',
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
                'Export transaction labels for this account. Compatible with wallets that support BIP-329.',
            exportSuccessfulToast: 'Labels exported',
            exportFailedToast: 'Labels export failed',
            fileSavingNotSupported: 'File saving isn’t supported on mobile.',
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
                'This transaction looks suspicious and may be a scam. <blogLink>Learn more</blogLink>',
            warningFakeToken: 'This transaction may include hidden or unrecognized tokens.',
            warningUnknownTx: "This transaction couldn't be fully verified.",
            warningDustAmount: 'This transaction contains dust amounts used in scams.',
            warningZeroAmount: 'This transaction has a zero amount and may be suspicious.',
            warningTrc10Transfer: 'This transaction is a TRC10 transfer and may be suspicious.',
            markedAsRecognized: 'You’ve marked this transaction as safe.',
            hideTransaction: 'Mark as suspicious',
            unhideTransaction: 'Mark as safe',
            warningUnsolicitedAssetOffer:
                "Someone offered you this balance, but you haven't received it. Claiming it needs a reserve.",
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
                notice: 'A zero-value transaction with a higher fee will be sent to your own address, cancelling the original transaction.',
                originalFeeLabel: 'Original fee',
                newFeeLabel: 'New fee',
                confirmButton: 'Cancel transaction',
                confirmOnDevice: 'Follow the instructions on your Trezor to confirm.',
                successToast: 'Transaction cancellation sent',
                errorToast: 'Transaction cancellation failed: {error}',
                errorToastGeneric: 'Transaction cancellation failed. Try again.',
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
                createAccount: 'Create account',
                updateAccount: 'Update account',
                deploySmartContract: 'Deploy smart contract',
                voteWitness: 'Vote witness',
                votedVotes: 'Voted with {votes} {votes, plural, one {vote} other {votes}}',
                freezeBalance: 'Freeze balance',
                unfreezeBalance: 'Unfreeze balance',
                withdrawBalance: 'Withdraw balance',
                claimRewards: 'Claim rewards',
                delegateResource: 'Delegate resource',
                undelegateResource: 'Undelegate resource',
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
                changeAddresses: 'Change {count, plural, one {address} other {addresses}}',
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
                    'Stake to earn ~{potentialRewards} {symbol} yearly at the current APY.',
                descriptionWithRewardsApr:
                    'Stake to earn ~{potentialRewards} {symbol} yearly at the current APR.',
                description: 'Make your {symbol} work for you. Start staking for rewards.',
            },
            yieldBanner: {
                description: 'Deposit your {symbol} in a vault and earn yield on it.',
            },
            discoveryFailedBanner: {
                title: 'Some accounts couldn’t load',
                description: 'Couldn’t load some accounts. Check your connection and try again.',
            },
            hiddenBanner: {
                suspiciousTitle: 'Flagged as suspicious',
                suspiciousDescription:
                    "You received this token without requesting it. It may be a phishing attempt. Don't interact with its website.",
                hiddenTitle: 'Hidden by you',
                hiddenDescription:
                    '{asset} doesn’t appear in your asset list, but it still works normally.',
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
        priceHistoryError: "Price history couldn't be loaded.",
        priceHistoryEmpty: 'No price history for this period.',
        retrievingData: 'Loading graph...',
        errorMessage: 'There are some problems loading the graph: ',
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
            'Entering a <bold>passphrase opens a different wallet</bold> secured by that phrase.',
        featureAuthorizationError: "The passphrase you've entered is incorrect.",
        alertCard: {
            paragraphWarning1: "It's essential to know how a passphrase works before using it.",
            paragraphWarning2: 'Keep your passphrase separate from your wallet backup and Trezor.',
            paragraphWarning3: 'No one can recover it—not even Trezor Support.',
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
            title: 'Checking Passphrase wallet for balances & transactions...',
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
            title: 'This Passphrase wallet is empty',
            confirmCard: {
                description: 'This wallet is empty and unused. Open it?',
                button: 'Yes, open',
            },
            expectingPassphraseWallet: {
                title: 'Expecting a Passphrase wallet with funds?',
                description: 'There may be a typo. Re-enter your passphrase.',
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
                title: 'Confirm empty Passphrase wallet',
                description: 'Re-enter your passphrase to open this wallet.',
                alertTitle:
                    "<bold>Make an offline backup of your passphrase. It can't be recovered</bold>, not even by Trezor Support.",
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
                    'If you transfer this token, your entire position moves with it and you stop earning yield.',
            },
        },
        outputs: {
            title: '{assetName} Send',
            correctNetworkMessage:
                "Make sure you're sending to an address\non {networkName}. <link>Learn more</link>",
            tokenOfNetworkSheet: {
                title: "You're sending {tokenSymbol} on {networkName}.",
                body: {
                    self: {
                        subtitle: 'Sending to yourself?',
                        text: 'Make sure your exchange or wallet supports this token on {networkName}.',
                    },
                    outside: {
                        subtitle: 'Sending to someone else?',
                        text: 'Confirm they can accept this token on {networkName}.',
                    },
                },
                warning: 'Sending to the wrong network may cause fund loss.',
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
                    convertedToLowercase: 'The address was converted to lowercase.',
                    addedBitcoincashPrefix: 'The address was updated with bitcoincash: prefix.',
                    convertedHexPrefixToLowercase:
                        'The 0X prefix of the address has been converted to 0x.',
                },
                checksum: {
                    label: "We've adjusted your address casing for checksum format. <link>Learn more</link>",
                    alert: {
                        title: 'This address needs to be converted to checksum format.',
                        body: 'This adjusts the address casing to checksum format to validate it. <link>Learn more</link>',
                        primaryButton: 'Convert',
                    },
                },
                solAssociatedAccountAddress: {
                    label: "You're sending funds to an associated account, like a token or staking account. <link>Learn more</link>",
                    alert: {
                        title: "Can't verify address history. Check if it's correct.",
                    },
                },
                addressQrLabel: 'Scan recipient address',
                qrNetworkMismatch:
                    'QR shows {qrNetwork}, but your account is on {accountNetwork}. Switch networks.',
                amountLabel: 'Amount to send',
                maxButton: 'Send max',
                destinationTag: {
                    label: 'Memo/Destination tag',
                    warning:
                        'Exchanges use this to identify your account. Get your memo/destination tag from your {network} account. Make sure you don’t need it.',
                    info: 'Exchanges need this to identify your account. Get your memo/destination tag from your exchange.',
                    linkText: "<link>What's this?</link>",
                },
                smartContract: {
                    alert: {
                        title: 'This is a smart contract address.',
                        description: 'Sending to a smart contract address may cause fund loss.',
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
                        "Recipient hasn't added {symbol}. They must add it to receive.",
                },
                cardano: {
                    tokenSendMinAdaAmount: {
                        title: 'Minimum {networkDisplaySymbol}',
                        description:
                            'Token transactions need a minimum of {networkDisplaySymbol}, based on type count.',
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
                info: 'Adds 1 {networkDisplaySymbol} to the fee.',
            },
            accountActivationFee: 'Activation fee',
            accountActivationFeeTitle: 'Activation fee',
            accountActivationFeeDescription:
                'New {networkName} accounts need a one-time 1 {networkDisplaySymbol} fee to activate.',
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
                message: 'Check spelling or try again',
            },
            notEnoughCoins: 'Select more coins to match amount or turn off coin control',
            utxos: {
                selected: 'Selected',
                remaining: 'Remaining to select',
                showDetails: 'Show details',
            },
            disable: {
                title: 'Turn off Coin Control?',
                description: 'Trezor Suite will auto-select coins to match your amount.',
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
                step1: 'Go to the app or website you got the address from.',
                step2: 'Compare the original address with your Trezor.',
                step3: 'If they match exactly, confirm on your Trezor.',
                ensSendingTo: 'Sending to {ensName}',
                ensWalletAddress: 'Wallet address: {address}',
                originBottomSheet: {
                    title: "What's the place of origin?",
                    subtitle: 'Think about how you got the address.',
                    exchange: {
                        header: 'Online exchange',
                        body: 'The original address is in your online exchange’s “receive” or “deposit” section.',
                    },
                    person: {
                        header: 'Person or friend',
                        body: 'If someone sent it, it was likely via a messaging app.',
                    },
                },
                compareBottomSheet: {
                    why: {
                        header: 'Why compare?',
                        body: 'Checking your Trezor against the original is the only secure way to check for errors or hacks.',
                    },
                    how: {
                        header: 'How to compare?',
                        body: 'Check both addresses—every character, start to finish.',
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
                deviceId: 'The security check (ID validity) failed.',
                invariability: 'Your Trezor model or color appears tampered.',
                entropy: 'Security check (entropy) failed.',
            },
            steps: {
                disconnectDevice: 'Disconnect your device from your phone.',
                avoidUsingDevice: 'Don’t use this device or send funds to it.',
                contactSupport: 'Proceed to Trezor Support and use Chat.',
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
                title: 'Earn is disabled in the portfolio tracker',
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
                titlePartial: 'Some of your Cardano is no longer earning rewards',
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
                subtitleWithMinimumBalance:
                    'You need at least {minAmount} {displaySymbol} in your account, network fees included. When it arrives, you can start staking immediately.',
                subtitleWithoutMinimum:
                    'Receive {displaySymbol} in this account. Once it arrives, you can stake right away.',
                subtitle:
                    'You need at least {minAmount} {displaySymbol} plus network fees in your account. When it arrives, you can start staking immediately.',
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
            reserveKept:
                "We've left {amount} {nativeSymbol} in your account so you can pay future network fees.",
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
                        'Stake your {displaySymbol} to help secure the network and earn rewards in return.',
                    firstItem:
                        'Your private keys stay on your Trezor device. Only you can initiate staking and unstaking, and Everstake never has access to your private keys.',
                    secondItem:
                        "Staked {displaySymbol} is held in Everstake's smart contracts and is subject to smart contract and operational risks that are not covered by your Trezor device's security protections.",
                },
                sol: {
                    firstItem:
                        'Stake your {displaySymbol} to earn rewards and boost network security.',
                    secondItem:
                        'With Trezor Suite, securely delegate your {displaySymbol} voting rights to Everstake. Earn rewards, rely on a trusted validator, keep full asset control.',
                },
                firstItem:
                    'Everstake protects your staked {displaySymbol} via smart contracts and infrastructure.',
                secondItem:
                    "When you stake, Everstake takes over responsibility for your funds' security.",
                title: 'Delegate to Everstake',
            },
            entryPeriodCard: {
                title: 'Confirm activation period',
                firstItem: 'Staking activation currently takes up to {entryPeriodInDays} days.',
                secondItem: "You can't cancel your stake during this time.",
            },
        },
        earnTransactionDataReviewScreen: {
            title: 'Confirm on Trezor',
            pendingTitle: 'Confirming stake…',
            amountLabel: 'Staking amount',
            completeTitle: 'Staking complete',
            completeAmountLabel: 'Staked',
            completeDescription:
                'Rewards start after {days, plural, one {# day} other {# days}} of warm-up',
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
                primaryButton: 'Dashboard',
            },
            pendingTransactionConflictAlert: {
                title: 'Pending transaction detected',
                description:
                    'An unstaking transaction is already pending for this account. Wait for it to confirm before unstaking again.',
                primaryButton: 'Dashboard',
            },
            signTransactionFailedAlert: {
                title: 'Transaction was not signed',
                description: 'Your account balance may have changed. Review and try again.',
                primaryButton: 'Retry',
            },
            successMessage: 'Ready',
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
            estimatedRewardsPlaceholder: 'Enter amount to view rewards',
            withdrawalFeesBanner:
                "We've left {amount} {displaySymbol} in your account so you can pay future network fees.",
            insufficientBalanceBanner:
                'Not enough {displaySymbol}. Staking requires at least {minAmount} {displaySymbol} plus fees.',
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
                amountBelowMin: 'Minimum to unstake: {minAmount} {networkSymbol}.',
            },
        },
        unstakeFlowScreen: {
            canClaimWarning:
                'You currently have {amount} from unstaking ready to claim. Claim it now, or wait until your new unstake is processed and claim everything at once.',
            instantlyAvailable: {
                label: 'Instantly available',
                infoTitle: 'Instantly available',
                infoDescription:
                    "Thanks to the staking pool's liquidity, part of your funds can be unstaked instantly. The rest follows the standard unstaking period.",
            },
            accountLimitBanner:
                'Unstaking is limited to {limit} accounts per transaction. You can unstake up to {amount} {symbol}. Repeat to unstake more.',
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
                    title: 'Enable {networkName} for stablecoin yield',
                    subtitle: 'Add {networkName} network to deposit stablecoins and earn yield.',
                    cta: 'Enable {networkName}',
                },
            },
            adaInfo: 'Your ADA stays accessible while staked.',
            claimRewards: {
                title: 'Bonus rewards to claim',
                subtitle: 'Select account to claim bonus rewards.',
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
                    title: 'Activate staking',
                },
                third: {
                    titleEthereum: 'Receive weekly rewards',
                    titleSolana:
                        'Receive rewards every ~{days, plural, one {# day} other {# days}}',
                    description: '~{apy}% APY',
                    title: 'Get weekly rewards',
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
                    title: 'Your deposited {tokenSymbol} is not locked.',
                    description: 'Withdraw anytime, subject to vault liquidity.',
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
            subtitle: 'Put your assets to work—earn yield.',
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
                title: 'Choose approval limit',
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
                    title: 'To increase the approval limit, first revoke the current one.',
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
                        "This deposit needs approval reset. Revoking isn't supported on mobile yet.",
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
                'The approval limit is too low. Revoke it and approve a higher amount.',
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
                'Network fees may exceed this amount. Your balance may decrease. Enter a higher amount.',
            maxWithdrawInfo:
                'Amount switched to {vaultTokenSymbol} to withdraw your entire balance, including yield earned up to the moment the transaction is processed.',
            title: 'Withdraw',
            supplied: 'Supplied:',
            maximumFee: 'Max fee',
            feeToBeCalculated: 'To be calculated',
            amountExceedsSupplied: 'Amount exceeds supplied balance.',
            validation: {
                amountIsZero: 'Amount must be greater than 0.',
                tooManyDecimals: 'Too many decimal places.',
            },
            withdrawMax: 'Withdraw max',
        },
        yieldClaimFlowScreen: {
            title: 'Claim rewards',
            rewards: 'Bonus rewards',
            rewardsLoadError: 'Unable to load bonus rewards',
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
            successMessage: 'Ready',
        },
        yieldDepositRevokeReviewScreen: {
            title: 'Confirm on Trezor',
            submitButton: 'Revoke approval',
            successMessage: 'Revoke approval transaction signed',
        },
        yieldDepositReviewScreen: {
            title: 'Confirm on Trezor',
            submitButton: 'Deposit',
            successMessage: 'Ready',
        },
        yieldWithdrawReviewScreen: {
            title: 'Confirm on Trezor',
            submitButton: 'Withdraw',
            redeemSubmitButton: 'Redeem',
            successMessage: 'Ready.',
        },
        yieldClaimReviewScreen: {
            title: 'Confirm on Trezor',
            submitButton: 'Claim now',
            successMessage: 'Ready.',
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
            sendAndBackToOverview: 'Send & overview',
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
                primaryButton: 'Homepage',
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
                            'A transaction is already pending for this account. Wait for it to confirm before trying again.',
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
                            'A transaction is already pending for this account. Wait for it to confirm before trying again.',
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
                            'A transaction is already pending for this account. Wait for it to confirm before trying again.',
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
                            'An approval revocation transaction is already pending for this account. Wait for it to confirm before trying again.',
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
                            'The deposit transaction was signed but could not be submitted to the network.',
                    },
                    pendingTransactionConflict: {
                        title: 'Deposit was not submitted',
                        description:
                            'A transaction is already pending for this account. Wait for it to confirm before trying again.',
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
                            'The withdrawal transaction was signed but could not be submitted to the network.',
                    },
                    pendingTransactionConflict: {
                        title: 'Withdrawal was not submitted',
                        description:
                            'A transaction is already pending for this account. Wait for it to confirm before trying again.',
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
                            'A transaction is already pending for this account. Wait for it to confirm before trying again.',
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
            apyDescription: 'Yearly staking reward estimate with compounding.',
            aprDescription: 'Yearly staking reward estimate without compounding.',
        },
        tron: {
            votes: 'Votes',
            allVotesAssigned: '{count, plural, one {# vote assigned} other {All # votes assigned}}',
            votesLeftBadge: '{count, plural, one {# unassigned vote} other {# unassigned votes}}',
            votesBottomSheet: {
                title: 'Assign all votes to earn more rewards.',
                description: 'Staking management is only available in Trezor Suite for desktop.',
            },
            votesLeftNotice:
                '{count, plural, one {# unassigned vote} other {# unassigned votes}}. Vote to earn rewards.',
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
        rewardsEveryBlock: 'Yield every block',
        positionValue: 'Position value',
        yearlyRewards: 'Your yearly yield',
        yearlyRewardsDeposited: '{amountWithSymbol} deposited',
        potentialRewards: 'Potential yearly yield',
        potentialRewardsIfYouAdd: 'If you add {amountWithSymbol}',
        tokenBalance: 'Vault token balance',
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
                title: 'Insufficient {displaySymbol} to cover fee.',
                description: 'Only {amount} available.',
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
                primaryButton: 'Dashboard',
            },
            pendingTransactionConflictAlert: {
                title: 'Pending transaction detected',
                description:
                    'A claim transaction is already pending for this account. Wait for it to confirm before claiming again.',
                primaryButton: 'Dashboard',
            },
            signTransactionFailedAlert: {
                title: 'Transaction was not signed',
                description: 'Your account balance may have changed. Review and try again.',
                primaryButton: 'Retry',
            },
            successMessage: 'Ready',
        },
        stakingBottomSheet: {
            description:
                'Staking accounts can be viewed but not managed in the Trezor Suite mobile app.',
            title: 'Manage staking in Trezor Suite desktop app',
        },
        claimSummaryOutputItem: {
            title: 'Total, fee included',
        },
        stablecoinYield: 'Stablecoin yield',
        stakedAutomatically: 'Staked automatically',
        fullBalance: 'Full balance',
        adaStaysFullyAccessuble: 'Your ADA stays accessible while staked.',
        infoBanner: {
            updateProviderTitle: 'Save your ADA rewards by updating provider',
            newProviderTitle: 'Earn ~{apy}% APY with our new provider',
            updateProviderButton: 'Update provider',
            providerReducingRewards:
                "You're earning almost 0% in ADA rewards. Switch to Everstake to earn up to {apy}% APY. Funds and rewards stay safe.",
            updateToNewProvider:
                'Update to Everstake and earn ~{apy}% APY. Your {symbol} with the old provider is safe; rewards stay, rates not guaranteed.',
            rewardsReduced: 'Cardano staking rewards reduced',
        },
        goToVault: 'Go to vault',
        yieldInsufficientBalance: {
            title: 'Not enough {tokenSymbol}',
            subtitle: 'Get more {tokenSymbol} in this account to earn yield.',
            getButton: 'Get more {tokenSymbol}',
        },
        ratePercentage: '~{apy}% Rate',
        stakingInsufficientBalance: {
            title: 'Not enough {displaySymbol}',
            subtitle: 'Minimum to stake: {minAmount} {displaySymbol}.',
            getButton: 'Get more {displaySymbol}',
        },
        rewardsPerEpoch: 'Next reward estimate',
        apy: 'Annual Percentage Yield',
        apr: 'Annual Percentage Rate',
        stakingCanBeManaged: 'Manage staking accounts in',
        trezorDesktop: 'Trezor Suite desktop app.',
        stakePendingCard: {
            totalStakePending: 'Pending stake',
            addingToStakingPool: 'Activate staking',
            activatingStake: 'Activating stake',
            totalStakeActivating: 'Pending stake',
            transactionPending: 'Transaction pending',
        },
        claimableCard: {
            claimable: 'Claimable',
            claimButton: 'Claim',
            readyToClaim: '{amount} ready to claim',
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
                description: 'Lock your rate for 15 min by paying a higher fee.',
            },
            float: {
                title: 'Floating-rate offers',
                titleOffers: 'Floating-rate offers',
                description: 'Get an estimated rate that updates in real time.',
            },
            dex: {
                title: 'DEX',
                description:
                    'A decentralized exchange (DEX) lets you trade {coinLabel} on the blockchain without a central authority.',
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
            quotesLoadingLabel: 'Looking for best offer...',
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
                    'Service provided by {companyName}, not Trezor. <link>Terms apply</link>',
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
                noProvidersAvailable: 'No providers for your country.',
                alert: {
                    labelBuy:
                        'For buys over 50,000 EUR, use Concierge for private, competitive, secure trades.',
                    labelSell:
                        'For sells over 50,000 EUR, use Concierge for private, competitive, secure trades.',
                    ctaBuy: 'Buy with Concierge',
                    ctaSell: 'Sell with Concierge',
                },
                infoCard: {
                    title: 'Large trades, made simple',
                    description:
                        'Get private, competitive pricing for trades over 50,000 EUR, handled by a specialist.',
                    items: {
                        pricing: {
                            title: 'Competitive pricing',
                            description: 'Avoid slippage with a tailored quote.',
                        },
                        specialist: {
                            title: 'Dedicated specialist',
                            description: 'One expert guides your trade and answers questions.',
                        },
                        execution: {
                            title: 'Faster execution & settlement',
                            description:
                                'Lock your price instantly. Funds usually arrive next business day.',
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
            buttonTitle: 'Select fiat',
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
                title: 'Amount not available',
                description: 'You can only enter the amount you pay when swapping.',
            },
        },
        assetSwitcher: {
            buttonAccessibilityLabel: 'Switch assets',
            inactiveNetworkAlert: {
                title: 'Pay with different asset',
                description:
                    'To pay with {asset} on {network}, enable this network in Settings first.',
            },
        },
        fiatCurrencySheet: {
            title: 'Currency',
            emptyTitle: 'Currency not found',
            emptyDescription: 'Check spelling or browse the list to pick one.',
            searchInputPlaceholder: 'Search country or ticker',
        },
        tradeableAssetsSheet: {
            title: 'Assets',
            emptyTitleText: 'No coin or token found',
            emptyDescriptionText: 'Check spelling or browse to select an asset.',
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
            emptyDescription: 'Check spelling or browse the list to pick one.',
            searchInputPlaceholder: 'Search tokens or address',
        },
        accountScreen: {
            accountEmpty: {
                title: 'No account',
                activate: 'Activate {network}',
                viewOnly: {
                    description: 'Connect your device to add a new account.',
                    title: 'Account not found',
                },
                networkNotEnabled: {
                    noAccountDescription: 'No accounts match your selected asset.',
                    title: 'Account not found',
                    description: 'No account for selected asset.',
                },
                portfolioTracker: {
                    description: 'No account for this asset in Portfolio Tracker.',
                    title: 'Account not found',
                },
            },
            addressEmpty: {
                title: 'Address not found',
                description: 'Check spelling or browse the list to pick one.',
            },
            titleStep1: 'Select account',
            receiveAddressTitle: 'Receive address',
            searchPlaceholder: 'Search',
            newAddress: 'New address',
            usedAddresses: 'Used addresses',
            step2Hint: 'Select to show account addresses',
            balanceFiat: 'Fiat balance',
            balanceCrypto: 'Balance in {coinLabel}',
        },
        validators: {
            min: 'Min is {min}',
            max: 'Max is {max}',
            noQuotes: 'No offers found. Adjust currency, assets, or amounts.',
            insufficientBalance: 'Insufficient funds',
            dustLimit: 'Amount is below the dust limit',
            networkReserve: 'Not enough {displaySymbol} left after network fees',
        },
        tradingBuyPreviewScreen: {
            title: 'Finish buying with {companyName}',
            subtitle: 'You’ll be redirected to the provider to finish payment.',
            buyVia: 'Buy with {companyName}',
            youPay: 'You pay',
            youGet: 'You get',
        },
        transactionSimulation: {
            title: 'Simulation by Blockaid',
            simulating: 'Simulating...',
            continueAnyway: 'Continue anyway',
            backToTradeForm: 'Back to trade form',
            issues: {
                priceImpact: {
                    title: 'You will lose {percent} in value',
                    bullet: 'You will lose {percent} in value.',
                    description:
                        'Low market liquidity is impacting this swap. Try another provider or wait.',
                },
                highRisk: {
                    title: 'High-risk swap detected',
                    description:
                        "This swap is flagged as unsafe. The provider's contract could risk your funds. Pick another provider.",
                },
                slippageTooLow: {
                    title: 'Slippage too low',
                    description:
                        'This swap may fail at your slippage. Your funds are safe, but the network fee will not be refunded. Increase slippage or pick another provider.',
                },
            },
        },
        tradingExchangePreviewScreen: {
            details: 'Transaction details',
            providerNamePlaceholder: 'Provider',
            providerReceiveAddressLabel: "{providerName}'s receive address",
            providerContractAddressLabel: "{providerName}'s contract address",
            confirmationAlertTitle: 'Could not confirm offer.',
            eip712Info: {
                bullet1: 'Just sign the order—no manual transaction needed',
                bullet2: 'No gas fees—the smart contract handles all automatically',
                bullet3: 'Your swap might complete in parts based on market conditions',
                title: 'You are swapping with {providerName}',
            },
            fiatDeviationWarning: 'Receiving {percent} less estimated.',
            title: 'Swap',
            fromAccount: 'From',
            toAccount: 'To',
            approvalSuccessAlert: 'Approval confirmed.',
        },
        tradingSellPreviewScreen: {
            headerTitle: 'Continue your sell on {companyName}',
            subtitle:
                'Finish all steps on {companyName} and then confirm the transaction on your Trezor.',
            sellVia: 'Sell with {companyName}',
            youPay: 'You pay',
            youGet: 'You get',
            fromAccount: 'From',
            toFiat: 'To',
            bankAccount: 'Bank account',
            verified: 'Verified',
            notVerified: 'Not verified',
            bankAccountSheetTitle: 'Select account',
            providerStatus: {
                confirming: 'Provider confirming sale',
                waitingForAddress: 'Waiting for provider receive address',
                upTo30Seconds: 'This may take up to 30 seconds.',
                startOver:
                    "If you didn't finish all steps on the provider site, go back and start a new sell. Your funds are safe.",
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
            sendTitle: 'Send {cryptoSymbol} to {companyName}',
            sendSubtitle: 'Verify amount and address on Trezor before confirming.',
            confirmOnTrezorAndSend: 'Confirm on Trezor & send',
        },
        composeAllowanceError: 'Could not estimate approval fees. Try again.',
        confirmApprovalError: 'Could not confirm approval. Try again.',
        tradingExchangeApprovalScreen: {
            limitLabel: 'Limit',
            currentLimitLabel: 'Current limit',
            newLimitLabel: 'New limit',
            unlimitedLabel: 'Unlimited',
            approveErrorAlert: 'Could not approve token. Try again.',
            approveTitle: 'Approve {symbol} spending',
            approveSubtitle: 'Allow provider to spend your {symbol} for swap.',
            revokeSuccessAlert: 'Revoked. Set higher limit.',
            lowLimitInfoAlert:
                'You have approved this token but limit is too low. Increase to continue.',
        },
        tradingExchangeRevokeScreen: {
            limitLabel: 'Limit',
            revokeErrorAlert: 'Revoke failed. Retry.',
            revokeTitle: 'Revoke {symbol} spending',
            revokeSubtitle: 'Remove provider permission to spend your {symbol} for swap.',
            lowLimitInfoAlert: 'Spending limit too low. Revoke and approve higher.',
        },
        tradingExchangeFlowScreen: {
            screenTitle: 'Trade',
            approveStep: {
                title: 'Approve spending',
                nextStepTitle: 'Approve',
                description: 'Let the provider use your {symbol} to process your swap.',
            },
            increaseStep: {
                title: 'Increase approved limit',
                description:
                    'Your current limit is too low. Let the provider access more {symbol} to process your swap.',
            },
            revokeStep: {
                title: 'Revoke approval spending',
                nextStepTitle: 'Revoke',
                description:
                    'To swap more {symbol}, first revoke your current approval. {symbol} requires this before approving a higher limit.',
            },
            swapStep: {
                title: 'Review your swap',
                nextStepTitle: 'Swap',
                approvalRequired: 'Approval required',
                approvalRequiredAlert: {
                    description:
                        'Approval lets the provider use only the {symbol} amount you choose. It’s needed because you picked a decentralized exchange, which never holds your funds. Your {symbol} stays in your wallet until the swap.',
                },
            },
        },
        tradingReviewOutputs: {
            title: 'Confirm on Trezor',
            submitButton: 'Send transaction',
            expiredAlert: {
                title: 'Transaction confirmation expired',
                description:
                    'Not confirmed on your Trezor in time. Go back to summary and try again.',
                button: 'Back to summary',
            },
            errorAlert: {
                title: 'Transaction failed',
                prepareTransactionDescription: 'We could not prepare the transaction. Try again.',
                signTransactionDescription:
                    'Your Trezor could not sign the transaction. Try again.',
                pushTransactionDescription: 'Could not send transaction to the network. Try again.',
                quoteExpiredDescription: 'Quote expired. Go back and get a new quote.',
                providerNoResponseDescription: 'Trading provider did not respond. Try again.',
                paymentRequestDescription: 'Could not create payment request. Try again.',
                deviceNotConnectedDescription: 'Connect Trezor and retry.',
                nonceDescription: 'Could not generate nonce. Try again.',
                verifyAddressDescription: 'Could not verify address. Try again.',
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
            approveTitle: 'Confirming approval',
            revokeTitle: 'Confirming revoke',
            subtitle: 'This may take a moment.',
            error: 'Could not confirm transaction. Try again.',
            date: 'Date',
            transactionId: 'Transaction ID',
            exploreInBlockchain: 'Explore on blockchain',
            approveHint: 'Don’t leave yet. You’ll sign the swap in a few seconds.',
            revokeAndApproveHint: 'Don’t leave yet. You’ll sign the approval in a few seconds.',
            approvalPendingAlert:
                'Approval still processing. When confirmed, you can use this approval with the same provider.',
            revocationPendingAlert:
                'Revocation still processing. Once confirmed, provider cannot spend your tokens.',
            approveHeaderTitle: 'Approve {symbol} spending',
            revokeHeaderTitle: 'Revoke {symbol} approval',
            pending: 'Pending',
        },
        exchangeApprovalLimitSheet: {
            title: 'Set limit',
            unlimitedCard: {
                info: 'Approve once and save network fees. This provider may spend any amount until you revoke.',
                alert: 'If the provider is compromised, all your {coinSymbol} can be lost.',
            },
            limitedCard: {
                info: 'Approve this amount for the provider. Valid until used or revoked, then a new approval and fee are needed.',
            },
        },
        bridgeSpeed: {
            title: 'Bridge speed',
            label: 'Bridge speed',
            feeFree: 'Free',
            forwardingFeeNote:
                "Circle also charges a {fee} forwarding fee, and it's already deducted from the amount you get.",
            fast: {
                title: 'Fast',
                description: 'Bridge sends {symbol} sooner for a small fee.',
            },
            standard: {
                title: 'Standard',
                description: 'Bridge sends {symbol} after a short wait.',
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
            settings: {
                description: 'Download a record of all your trades, including swap, buy and sell.',
                exportButton: 'Export history',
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
                        'Your transaction failed or was rejected. Your payment method was not charged.',
                    sellDescription:
                        'Transaction did not go through. Your funds are safe in your account.',
                    swapDescription:
                        'Transaction did not go through. Your funds are safe in your account.',
                    description:
                        'Your transaction failed or was rejected. Your payment method was not charged.',
                },
                waitingAlert: {
                    title: 'Waiting for your payment...',
                    description: 'Tap to complete details on provider site.',
                    button: 'Proceed to pay',
                },
                convertingAlert: {
                    title: 'Converting crypto...',
                    description: 'Your swap is processing. May take a few minutes.',
                },
                kycAlert: {
                    title: 'KYC required',
                    description: 'Finish identity verification to continue your transaction.',
                    button: 'Provider support',
                },
                sendingAlert: {
                    title: 'Sending crypto...',
                    description: 'Transaction is processing. Wait for confirmation.',
                },
                buy: 'Buy',
                exchange: 'Swap',
                sell: 'Sell',
                checkOrderStatus: "Check order status on the provider's website.",
                providerSupport: 'Provider support',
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
                'Trading needs internet. Check your phone settings and try again.',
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
            kycRequired: 'KYC required',
            lessToReceiveThanRequested: '{percent} less to receive than requested ({amount})',
        },
        myAssetScreen: {
            title: 'Your assets',
            searchInputPlaceholder: 'Search assets',
            emptyTitle: 'No assets found',
            emptyDescription: 'No assets available for this action.',
            noPair: {
                note: 'No pair',
                toast: 'No trading pair',
            },
            lowBalance: 'Low balance',
            nonTradeable: 'Not tradeable',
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
                title: 'Max slippage',
                description:
                    'Set your maximum price difference. Higher means more likely to succeed. Lower protects your price but may fail.',
                confirm: 'Confirm custom slippage',
                inputLabel: 'Slippage',
            },
        },
        myAssetSheet: {
            title: 'Your assets',
            searchInputPlaceholder: 'Search assets',
            emptyTitle: 'No assets found',
            emptyDescription: 'No assets available for this action.',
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
        submitError: 'Feedback could not be sent. Try again.',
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
            success: 'Language set to {languageName}',
            failure: {
                title: 'Translation download failed',
                description: 'Check your internet and try again.',
            },
        },
        updateCard: {
            newVersionAvailable: 'New firmware available',
        },
        changelog: {
            button: "See what's new",
            title: "See what's new",
            changelogUnavailable: 'No changelog available',
        },
        firmwareInfoScreen: {
            title: {
                update: 'Firmware update',
                install: 'Install firmware',
            },
            subtitle: "Firmware is your Trezor's OS.",
            list: {
                item1: {
                    update: 'This firmware update may take some time to complete.',
                    install: 'Firmware installation may take a while.',
                },
                item2: '<b>Keep the app open during installation</b> —closing it could corrupt the firmware. ',
                item3: {
                    update: 'While the firmware is updating, leave your phone as is. It will remain on throughout the update.',
                    install: 'Let the installation finish before using your phone.',
                },
            },
            installButton: 'Install firmware',
            updateButton: 'Update now',
            cancelButton: 'Cancel installation',
        },
        firmwareUpdateScreen: {
            updateFirmware: 'Update firmware',
            skipButton: 'Skip',
            title: 'Firmware update',
            subtitle: "Firmware is your Trezor's OS.",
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
                    title: 'Keep the app open.',
                    button: 'Why?',
                },
                alert: {
                    title: 'Leaving the app would corrupt the firmware and you’d need to start the installation over.',
                    button: 'Got it',
                },
            },
            goodToKnow: {
                title: 'Good to know',
                device: {
                    title: 'Trezor device',
                    body: "You're in control. Nothing leaves your wallet until you confirm it on your Trezor.",
                },
                assets: {
                    title: 'Your assets',
                    body: 'Your assets live on the blockchain, not on your Trezor. Your Trezor lets you access them.',
                },
                suite: {
                    title: 'Trezor Suite',
                    body: 'Trezor Suite is where you view and manage your assets. Your Trezor keeps them secure.',
                },
                backup: {
                    title: 'Wallet backup',
                    body: 'If your Trezor ever gets lost or stolen, your wallet backup lets you recover your funds.',
                },
                openSource: {
                    title: 'Open source',
                    body: "Trezor's hardware and firmware are open source, so anyone can check how they work.",
                },
                history: {
                    title: 'Since 2014',
                    body: 'Trezor pioneered hardware wallets back in 2014.',
                },
                name: {
                    title: 'The name',
                    body: '"Trezor" means "vault" in Czech.',
                },
                worldwide: {
                    title: 'Worldwide',
                    body: 'From Prague to the other side of the world, Trezor is used in over 150 countries.',
                },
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
                'This view shows only the last 12 months of transactions. For older activity, check the blockchain explorer.',
            confirmButton: 'Got it',
        },
        solanaLimitedHistoryBanner: {
            title: 'Only the latest 100 transactions per token are shown',
            description: 'For full history, view on the blockchain explorer.',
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
            submitButton: 'Review & sign',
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
                signSuccessMessage: 'Ready',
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
                solanaStakingFeeEstimateInvalid: 'Invalid network fee estimate. Try again.',
                solanaStakingNothingToClaim:
                    'No SOL is currently available to claim. Your staking balance may have changed.',
                remainingBalanceLessThanRent:
                    'After sending this amount, your account will have SOL remaining lower than the rent.',
                amountNotEnoughCurrencyFeeWithEthAmount:
                    'Insufficient {networkDisplaySymbol} to cover the current transaction fee',
                customFeeLimitBelowRecommended: 'Gas limit is too low.',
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
            restrictedTitle: 'Trading not available in your region',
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
                'Select your state of residence to see available offers.',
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
            reserveInfo: '<link>Reserved balance</link> increases by {reserve}.',
            reviewAndSign: 'Review and sign',
            activationFailed: 'Activation failed',
            activationFailedDescription: 'Could not activate token. Try again.',
            unexpectedError: 'Something went wrong. Try again.',
            insufficientBalance:
                'Insufficient funds. You need {required} but only have {available}.',
        },
        manualInput: {
            title: 'Activate token manually',
            subtitle: 'To activate a token, enter its asset code and issuer address.',
            assetCode: 'Asset code',
            assetCodePlaceholder: 'e.g. SHX',
            assetCodeError: 'Invalid asset code. Must be 1–12 letters or numbers.',
            issuerAddressPlaceholder: 'e.g. GARDNV3Q...',
            issuerAddressError: 'Invalid issuer address. Enter a valid Stellar address.',
            contractIdUnknown:
                'Unrecognized contract ID. Enter asset code and issuer address instead.',
        },
        deactivationFee: {
            warningText:
                "You can't receive, send, or trade this token until you reactivate. Deactivating returns the {reserve} reserve to your assets.",
            deactivationFailed: 'Deactivation failed',
            deactivationFailedDescription: 'Could not deactivate token. Try again.',
            cantDeactivateTitle: "Can't deactivate token with a balance",
            cantDeactivateDescription:
                'Transfer or convert your balance to zero first. Try selling for XLM.',
        },
    },
    networks: {
        initialSetup: {
            title: 'Add your networks',
            subtitle: 'Enable networks to buy or receive assets. Change your selection anytime.',
            banner: 'Change networks anytime in Settings.',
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
                subtitle: 'All important notifications will appear here.',
            },
            sectionNew: '{count, plural, one {# Unread} other {# Unread}}',
            sectionRead: 'All read',
            txSent: 'Sent from {account}',
            txReceived: 'Received to {account}',
            txConfirmed: 'Transaction in {account} confirmed',
            txFailed: 'Transaction in {account} failed',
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
            invalid: 'Invalid address',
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
            invalid: 'Invalid signature',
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
                'You’ve reached {periodReferralLimit} referrals or {periodRewardAmountLimit} in rewards in the last {periodDurationMonths} months. Your link will work again on {periodResetsAt}. Until then, the {friendDiscountPercentage}% discount and rewards are paused.',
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
                answer: 'Your reward is pending for {cardWaitingPeriodDays} days after your friend pays by card, or {otherWaitingPeriodDays} days with another payment. This allows time for returns or cancellations. When it ends, your voucher will appear in Trezor Suite.',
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
    moduleDemoAccountQuestionnaire: {
        intro: {
            title: 'Help improve Trezor Suite',
            subtitle: 'Answer two quick questions to help improve your experience.',
            note: 'It’s anonymous and takes less than a minute.',
            primaryCta: 'Yes, continue',
            secondaryCta: 'Not interested',
        },
        reason: {
            title: 'Why did you choose Trezor Suite?',
            options: {
                considering: "I'm considering a hardware wallet",
                ad: 'Saw an online ad',
                friend: 'Heard about Trezor from a friend',
            },
        },
        suiteAction: {
            title: 'What did you want to do in Trezor Suite?',
            options: {
                explore: 'I wanted to explore the app and its features.',
                transaction: 'I wanted to send and receive crypto.',
                hardwareWallet: 'I wanted to learn how a hardware wallet works with Trezor Suite.',
            },
        },
        noneOption: 'None of the above',
        success: {
            title: 'Thanks for your help.',
            subtitle: 'Your responses help us build the best mobile experience.',
            recommendationsHeading: 'You might also like:',
            recommendations: {
                hardwareWallet: 'What is a hardware wallet?',
                trezorSecurity: 'What makes Trezor secure?',
                trezorSafe7: 'Introducing Trezor Safe 7',
            },
            backCta: 'Back to Dashboard',
        },
    },
};
