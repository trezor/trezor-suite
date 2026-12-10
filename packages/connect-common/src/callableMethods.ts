export const connectPrivilegedMethods = [
    'getFirmwareHash',
    'resetDevice',
    'loadDevice',
    'recoveryDevice',
    'wipeDevice',
    'backupDevice',
    'changePin',
    'changeWipeCode',
    'changeLanguage',
    'applySettings',
    'applyFlags',
    'authenticateDevice',
    'setBusy',
    'setBrightness',
    'bleUnpair',
    'thpGetCredentials',
    'thpRemoveCredentials',
    'telemetryGet',
    'pingDevice',
    'getNonce',
    'getSettings',
    // Evolu identity operations export secret key material, so they are privileged and must not be
    // reachable by 3rd-party hosts through the public API.
    'evoluGetNode',
    'evoluSignRegistrationRequest',
    'evoluGetDelegatedIdentityKey',
    // WARD's relay hands wardd a secret derived from the wallet's Evolu node.
    'wardRelaySync',
    'wardRelayFlush',
    'wardRelayCatchUp',
    'wardRelayStatus',
    // These take a wardd session, so they hand wardd the same secret.
    'wardDisplayAddress',
    'wardDeleteEntry',
    // Suite's own firmware update, discovery and coinjoin authorization.
    'firmwareUpdate',
    'discoverAccounts',
    'authorizeCoinjoin',
    'cancelCoinjoinAuthorization',
    // Suite's own Bitcoin transactions.
    'describeTransaction',
    // Suite's own Solana transactions.
    'solanaDescribeTransaction',
    // Suite's own Ethereum transactions.
    'ethereumDescribeTransaction',
] as const;

// Served by Trezor Suite itself, see TrezorConnectPopup.
export const connectPopupMethods = [
    'pushTransaction',
    'getAccountInfo',
    'sendTransaction',
    'selectAccount',
] as const;

const connectCallableMethodGroups = {
    device: [
        'getFeatures',
        'getDeviceState',
        'showDeviceTutorial',
        'requestLogin',
        'cipherKeyValue',
        'unlockPath',
        'getOwnershipId',
        'getOwnershipProof',
    ],
    account: ['getAddress', 'getPublicKey', 'signMessage', 'verifyMessage', 'getCoinInfo'],
    bitcoin: ['signTransaction', 'composePsbt', 'composeTransaction'],
    ethereum: [
        'ethereumGetAddress',
        'ethereumGetPublicKey',
        'ethereumSignTransaction',
        'ethereumSignMessage',
        'ethereumSignTypedData',
        'ethereumVerifyMessage',
    ],
    cardano: [
        'cardanoGetAddress',
        'cardanoGetPublicKey',
        'cardanoGetNativeScriptHash',
        'cardanoSignTransaction',
        'cardanoSignMessage',
        'cardanoComposeTransaction',
    ],
    monero: [
        'moneroGetAddress',
        'moneroGetWatchKey',
        'moneroKeyImageSync',
        'moneroSignTransaction',
    ],
    ripple: ['rippleGetAddress', 'rippleSignTransaction'],
    solana: [
        'solanaGetAddress',
        'solanaGetPublicKey',
        'solanaSignTransaction',
        'solanaSignMessage',
        'solanaComposeTransaction',
    ],
    stellar: ['stellarGetAddress', 'stellarSignTransaction'],
    tron: ['tronGetAddress', 'tronSignTransaction', 'tronComposeTransaction'],
    nostr: ['nostrGetPublicKey', 'nostrSignEvent'],
    ward: [
        'wardGetEntry',
        'wardSetEntry',
        'wardSetPointer',
        'wardQueueSetEntry',
        'wardQueueGetEntry',
        'wardQueueDeleteEntry',
        'wardFlushQueue',
        'wardResetApp',
    ],
} as const;

// Implemented by Connect core for every API, see TrezorConnectCallable.
export const connectCallableMethods = Object.values(connectCallableMethodGroups).flat();

// The methods hosts call, see TrezorConnectHostMethods.
export const connectHostMethods = [...connectCallableMethods, ...connectPopupMethods];

// The methods Connect core implements, see TrezorConnectCoreMethods.
export const connectCoreMethods = [...connectCallableMethods, ...connectPrivilegedMethods];
