import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, randomBytes, utf8ToBytes } from '@noble/hashes/utils.js';

import { deviceActions } from '@suite-common/device';
import {
    type PersistentDeviceData,
    type StoredAuthenticateDeviceResult,
    type StoredEntropyCheckResult,
    type TrezorDevice,
} from '@suite-common/suite-types';
import { getBrowserName, getBrowserVersion, getOsVersion } from '@suite-common/suite-utils';
import { accountsActions } from '@suite-common/wallet-core';
import { type Account, type DiscoveryStatus } from '@suite-common/wallet-types';
import { DEVICE } from '@trezor/connect';
import type { VerifyAuthenticityProofResult } from '@trezor/device-authenticity';
import {
    getCommitHash,
    getEnvironment,
    getOsName,
    getPlatformLanguages,
    getScreenHeight,
    getScreenWidth,
    getSuiteVersion,
    getWindowHeight,
    getWindowWidth,
    isCodesignBuild,
} from '@trezor/env-utils';
import { type DeepPartial, type KeysOfUnion } from '@trezor/type-utils';

import { type LogEntry } from './types';

export const REDACTED_REPLACEMENT = '[redacted]';

// Never persisted or exported, so tokens match within one app run but cannot be linked across runs
// or confirmed by hashing a known device id. Created on first use, not on import, so that importing
// this module never depends on crypto.getRandomValues being polyfilled yet.
let deviceIdSalt: Uint8Array | undefined;

/** Lets a redacted log match one device across its sections without revealing the device id. */
export const redactDeviceId = (deviceId: string | null | undefined) => {
    if (!deviceId) return REDACTED_REPLACEMENT;

    deviceIdSalt ??= randomBytes(16);
    const token = bytesToHex(hmac(sha256, deviceIdSalt, utf8ToBytes(deviceId))).slice(0, 8);

    return `[redacted-${token}]`;
};

export const startTime = new Date().toUTCString();

export const prettifyLog = (json: Record<any, any>) => JSON.stringify(json, null, 2);

// [typescript-performance]: Keep this explicit type to prevent TypeScript from expanding the
// inferred type in the emitted declaration.
type RedactedAccount = Omit<
    DeepPartial<Account>,
    | 'descriptor'
    | 'deviceState'
    | 'addresses'
    | 'balance'
    | 'availableBalance'
    | 'formattedBalance'
    | 'history'
    | 'tokens'
    | 'utxo'
    | 'metadata'
    | 'key'
    | 'misc'
    | 'accountLabel'
> & {
    descriptor: string;
    deviceState: string;
    addresses: string;
    balance: string;
    availableBalance: string;
    formattedBalance: string;
    history: string;
    tokens: (object | undefined)[] | undefined;
    utxo: string;
    metadata: string;
    key: string;
    misc: object | undefined;
    accountLabel: string | undefined;
};

type AccountToken = NonNullable<Account['tokens']>[number];

const redactedTokenKeys = new Set<keyof AccountToken>([
    'balance',
    'totalReceived',
    'totalSent',
    'accounts',
    'multiTokenValues',
    'ids',
]);

// Balances and addresses that some networks keep in `misc`.
const redactedAccountMiscKeys = new Set<KeysOfUnion<NonNullable<Account['misc']>>>([
    'stakingPools',
    'addressAliases',
    'tronResources',
    'solStakingAccounts',
    'solExternalStakingAccounts',
]);

// Values that are not set stay as they are, so the log still shows which fields were present.
const redactPresentValues = (source: object, redactedKeys: ReadonlySet<string>): object =>
    Object.fromEntries(
        Object.entries(source).map(([key, value]) => [
            key,
            redactedKeys.has(key) && value != null ? REDACTED_REPLACEMENT : value,
        ]),
    );

export const redactAccount = (
    account: DeepPartial<Account> | undefined,
): RedactedAccount | undefined => {
    if (!account) return undefined;

    return {
        ...account,
        descriptor: REDACTED_REPLACEMENT,
        deviceState: REDACTED_REPLACEMENT,
        addresses: REDACTED_REPLACEMENT,
        balance: REDACTED_REPLACEMENT,
        availableBalance: REDACTED_REPLACEMENT,
        formattedBalance: REDACTED_REPLACEMENT,
        history: REDACTED_REPLACEMENT,
        tokens: account.tokens?.map(token =>
            token ? redactPresentValues(token, redactedTokenKeys) : token,
        ),
        utxo: REDACTED_REPLACEMENT,
        metadata: REDACTED_REPLACEMENT,
        key: REDACTED_REPLACEMENT,
        accountLabel: account.accountLabel ? REDACTED_REPLACEMENT : undefined,
        misc: account.misc
            ? {
                  ...redactPresentValues(account.misc, redactedAccountMiscKeys),
                  staking:
                      'staking' in account.misc
                          ? {
                                ...account.misc.staking,
                                address: REDACTED_REPLACEMENT,
                                rewards: REDACTED_REPLACEMENT,
                                poolId: account.misc.staking?.poolId ? REDACTED_REPLACEMENT : null,
                            }
                          : undefined,
              }
            : undefined,
    };
};

// [typescript-performance]: Keep this explicit type to prevent TypeScript from expanding the
// inferred type in the emitted declaration.
type RedactedDevice = Omit<
    DeepPartial<TrezorDevice>,
    | 'id'
    | 'label'
    | 'state'
    | 'firmwareReleaseConfigInfo'
    | 'features'
    | 'metadata'
    | 'passwords'
    | 'key'
    | 'descriptor'
    | 'thp'
> & {
    id: string;
    label: string | undefined;
    state: string;
    firmwareReleaseConfigInfo: string | undefined;
    features: object | undefined;
    metadata: string | undefined;
    passwords: string | undefined;
    key: string | undefined;
    descriptor: object | undefined;
    thp: object | undefined;
};

// [typescript-performance]: Keep this explicit type to prevent TypeScript from expanding the
// inferred type in the emitted declaration.
type DeviceWithRedactedSecrets = Omit<
    DeepPartial<TrezorDevice>,
    'metadata' | 'passwords' | 'thp'
> & {
    metadata: string | undefined;
    passwords: string | undefined;
    thp: object | undefined;
};

/**
 * Redacts the labeling and password manager keys and the THP pairing credentials. Applied to every
 * logged device, because they are never needed for debugging, even in a log with sensitive data.
 */
export const redactDeviceSecrets = (
    device: DeepPartial<TrezorDevice>,
): DeviceWithRedactedSecrets => ({
    ...device,
    metadata: device.metadata ? REDACTED_REPLACEMENT : undefined,
    passwords: device.passwords ? REDACTED_REPLACEMENT : undefined,
    thp: device.thp ? { ...device.thp, credentials: REDACTED_REPLACEMENT } : undefined,
});

// [typescript-performance]: Keep this explicit type to prevent TypeScript from expanding the
// inferred type in the emitted declaration.
type AccountWithRedactedSecrets = Omit<DeepPartial<Account>, 'metadata'> & {
    metadata: string | undefined;
};

/** Redacts the labeling keys. Applied to every logged account, see `redactDeviceSecrets`. */
export const redactAccountSecrets = (
    account: DeepPartial<Account>,
): AccountWithRedactedSecrets => ({
    ...account,
    metadata: account.metadata ? REDACTED_REPLACEMENT : undefined,
});

export const redactDevice = (
    device: DeepPartial<TrezorDevice> | undefined,
): RedactedDevice | undefined => {
    if (!device) return undefined;

    return {
        ...redactDeviceSecrets(device),
        id: redactDeviceId(device.id),
        label: device.label ? REDACTED_REPLACEMENT : undefined,
        state: REDACTED_REPLACEMENT,
        firmwareReleaseConfigInfo: device.firmwareReleaseConfigInfo
            ? REDACTED_REPLACEMENT
            : undefined,
        features: device.features
            ? {
                  ...device.features,
                  device_id: redactDeviceId(device.features.device_id),
                  session_id: device.features.session_id ? REDACTED_REPLACEMENT : undefined,
                  label: device.features.label ? REDACTED_REPLACEMENT : undefined,
              }
            : undefined,
        key: device.key ? REDACTED_REPLACEMENT : undefined,
        descriptor: device.descriptor
            ? { ...device.descriptor, id: REDACTED_REPLACEMENT }
            : undefined,
    };
};

type RedactedStoredEntropyCheckResult = Omit<StoredEntropyCheckResult, 'xpubHashes'> & {
    xpubHashes?: StoredEntropyCheckResult['xpubHashes'] | string;
};

// These fields must be omitted: `descriptors` and `thp` are duplicated, `delegatedIdentityKey` is encrypted, but very sensitive.
export type RedactedPersistentDeviceDataState = Omit<
    PersistentDeviceData,
    'delegatedIdentityKey' | 'descriptors' | 'thp' | 'lastEntropyCheckResult'
> & {
    lastEntropyCheckResult?: RedactedStoredEntropyCheckResult;
};

const redactEntropyCheckResult = (
    entropyCheckResult: StoredEntropyCheckResult | undefined,
): RedactedStoredEntropyCheckResult | undefined =>
    entropyCheckResult?.xpubHashes === undefined
        ? entropyCheckResult
        : { ...entropyCheckResult, xpubHashes: REDACTED_REPLACEMENT };

const redactSerialNumber = (
    result: VerifyAuthenticityProofResult,
): VerifyAuthenticityProofResult =>
    result.serialNumber === undefined ? result : { ...result, serialNumber: REDACTED_REPLACEMENT };

const redactAuthenticityResult = (
    authenticityResult: StoredAuthenticateDeviceResult,
): StoredAuthenticateDeviceResult => {
    if (authenticityResult === undefined || !('optigaResult' in authenticityResult)) {
        return authenticityResult;
    }

    return {
        ...authenticityResult,
        optigaResult: redactSerialNumber(authenticityResult.optigaResult),
        tropicResult:
            authenticityResult.tropicResult && redactSerialNumber(authenticityResult.tropicResult),
        mcuResult: authenticityResult.mcuResult && redactSerialNumber(authenticityResult.mcuResult),
    };
};

// Always omit needless properties, and if shouldHideSensitiveData, redact the remaining sensitive properties.
export const redactPersistentDeviceData = (
    persistentDeviceData: PersistentDeviceData,
    shouldHideSensitiveData: boolean,
): RedactedPersistentDeviceDataState => {
    // These fields should never be sent, because they are not only sensitive, but also duplicated.
    const { delegatedIdentityKey, descriptors, thp, ...loggedData } = persistentDeviceData;
    if (!shouldHideSensitiveData) return loggedData;

    return {
        ...loggedData,
        device_id: loggedData.device_id
            ? redactDeviceId(loggedData.device_id)
            : loggedData.device_id,
        label: loggedData.label ? REDACTED_REPLACEMENT : loggedData.label,
        lastEntropyCheckResult: redactEntropyCheckResult(loggedData.lastEntropyCheckResult),
        authenticityResult: redactAuthenticityResult(loggedData.authenticityResult),
    };
};

type RedactedPassphraseDuplicateDiscoveryStatus = Omit<
    Extract<DiscoveryStatus, { status: 'passphrase-duplicate' }>,
    'duplicateDeviceStaticSessionId'
> & {
    duplicateDeviceStaticSessionId: string;
};

export type RedactedDiscoveryStatus =
    | Exclude<DiscoveryStatus, { status: 'passphrase-duplicate' }>
    | RedactedPassphraseDuplicateDiscoveryStatus;

export const redactDiscovery = (
    discovery: DiscoveryStatus | undefined,
): RedactedDiscoveryStatus | undefined => {
    if (discovery?.status !== 'passphrase-duplicate') {
        return discovery;
    }

    return {
        ...discovery,
        duplicateDeviceStaticSessionId: REDACTED_REPLACEMENT,
    };
};

export const redactAction = (action: LogEntry): LogEntry => {
    if (accountsActions.updateSelectedAccount.match(action)) {
        return {
            ...action,
            payload: {
                ...action.payload,
                account: redactAccount(action.payload?.account),
                network: undefined,
                discovery: undefined,
            },
        };
    }

    let payload: LogEntry['payload'];

    switch (action.type) {
        case accountsActions.createAccount.type:
        case accountsActions.updateAccount.type:
            payload = redactAccount(action.payload?.account);
            break;
        case DEVICE.CONNECT:
        case deviceActions.setRememberDevice.type:
            payload = { ...action.payload, device: redactDevice(action.payload?.device) };
            break;
        case DEVICE.DISCONNECT:
        case deviceActions.updateSelectedDevice.type:
            payload = redactDevice(action.payload);
            break;
        default:
            return action;
    }

    return {
        ...action,
        payload,
    };
};

export const getEnvironmentInfo = async () => ({
    environment: getEnvironment(),
    suiteVersion: getSuiteVersion(),
    commitHash: getCommitHash(),
    isDev: !isCodesignBuild(),
    browserName: getBrowserName(),
    browserVersion: getBrowserVersion(),
    osName: getOsName(),
    osVersion: await getOsVersion(),
    windowWidth: getWindowWidth(),
    windowHeight: getWindowHeight(),
    screenWidth: getScreenWidth(),
    screenHeight: getScreenHeight(),
    platformLanguages: getPlatformLanguages().join(','),
});

export type LogsEnvironmentInfo = Awaited<ReturnType<typeof getEnvironmentInfo>>;
