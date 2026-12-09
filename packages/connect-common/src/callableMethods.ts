export const connectManagementMethods = [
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
    // Suite's own Bitcoin transactions.
    'describeTransaction',
    // Suite's own Solana transactions.
    'solanaDescribeTransaction',
    // Suite's own Ethereum transactions.
    'ethereumDescribeTransaction',
] as const;

const connectPublicCallableMethodGroups = {
    device: [
        'getFeatures',
        'getDeviceState',
        'firmwareUpdate',
        'showDeviceTutorial',
        'requestLogin',
        'cipherKeyValue',
        'unlockPath',
        'getOwnershipId',
        'getOwnershipProof',
    ],
    blockchain: ['pushTransaction'],
    account: [
        'getAddress',
        'getPublicKey',
        'getAccountInfo',
        'discoverAccounts',
        'selectAccount',
        'signMessage',
        'verifyMessage',
        'getCoinInfo',
    ],
    bitcoin: [
        'sendTransaction',
        'signTransaction',
        'composePsbt',
        'composeTransaction',
        'authorizeCoinjoin',
        'cancelCoinjoinAuthorization',
    ],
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
        'wardRelay',
    ],
} as const;

export const connectPublicCallableMethods = Object.values(connectPublicCallableMethodGroups).flat();

export const connectCallableMethods = [
    ...connectPublicCallableMethods,
    ...connectManagementMethods,
];
