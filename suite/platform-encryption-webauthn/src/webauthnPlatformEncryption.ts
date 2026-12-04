import {
    type DecryptParams,
    type DecryptionError,
    DecryptionFailed,
    type EncryptParams,
    type EncryptableBranded,
    type EncryptedHex,
    type EncryptionError,
    EncryptionLocked,
    EncryptionUnavailable,
    type PlatformEncryption,
    type WebauthnAuthenticatorDep,
    type WebauthnCredentialIdHex,
    asEncryptedHex,
    asPlatformEncryptionStrategyId,
    asWebauthnCredentialIdHex,
} from '@suite-common/platform-encryption';
import { type Result, err, ok } from '@trezor/type-utils';

import { type WebauthnCredentialIdStorage } from './credentialIdStorage';
import { bytesToHex, getRandomBytes, hexToBytes } from './hex';

export const WEBAUTHN_STRATEGY_ID = asPlatformEncryptionStrategyId('webauthn');

const FORMAT_VERSION = 2;
const CREDENTIAL_ID_LENGTH_BYTES = 2;
const KEY_SALT_LENGTH = 32;
const IV_LENGTH = 12;
const HKDF_INFO = 'trezor-suite-platform-encryption';
// A fixed PRF input makes the passkey yield the same secret on every evaluation and device.
const PRF_INPUT_HEX = bytesToHex(new TextEncoder().encode('trezor-suite/platform-encryption/v1'));
// After a refused or failed prompt, no new prompt is shown for this long.
export const PROMPT_COOLDOWN_MS = 5_000;

export type WebauthnPlatformEncryptionDeps = WebauthnAuthenticatorDep & {
    credentialIdStorage: WebauthnCredentialIdStorage;
    now: () => number;
};

/** @serviceContract */
export type LockablePlatformEncryption = PlatformEncryption & {
    /** Loads the root key, asking the passkey unless it is loaded already. */
    unlock: () => Promise<Result<void, EncryptionError>>;
    /** Drops the root key, so the next operation asks the passkey again. */
    lock: () => void;
};

type RootKey = {
    key: CryptoKey;
    credentialIdHex: WebauthnCredentialIdHex;
};

type ParsedCiphertext = {
    /** The passkey that encrypted the value, so no other passkey is asked to decrypt it. */
    credentialIdHex: WebauthnCredentialIdHex;
    salt: Uint8Array<ArrayBuffer>;
    iv: Uint8Array<ArrayBuffer>;
    ciphertext: Uint8Array<ArrayBuffer>;
};

const parseCiphertext = (value: string): ParsedCiphertext | undefined => {
    const bytes = hexToBytes(value);
    if (bytes === undefined || bytes.length < 1 + CREDENTIAL_ID_LENGTH_BYTES) {
        return undefined;
    }

    const credentialIdLength = new DataView(bytes.buffer).getUint16(1);
    const offset = 1 + CREDENTIAL_ID_LENGTH_BYTES + credentialIdLength;
    const headerLength = offset + KEY_SALT_LENGTH + IV_LENGTH;
    if (bytes[0] !== FORMAT_VERSION || credentialIdLength === 0 || bytes.length <= headerLength) {
        return undefined;
    }

    return {
        credentialIdHex: asWebauthnCredentialIdHex(
            bytesToHex(bytes.slice(1 + CREDENTIAL_ID_LENGTH_BYTES, offset)),
        ),
        salt: bytes.slice(offset, offset + KEY_SALT_LENGTH),
        iv: bytes.slice(offset + KEY_SALT_LENGTH, headerLength),
        ciphertext: bytes.slice(headerLength),
    };
};

type DeriveMessageKeyParams = {
    rootKey: CryptoKey;
    salt: Uint8Array<ArrayBuffer>;
};

const deriveMessageKey = ({ rootKey, salt }: DeriveMessageKeyParams) =>
    crypto.subtle.deriveKey(
        { name: 'HKDF', hash: 'SHA-256', salt, info: new TextEncoder().encode(HKDF_INFO) },
        rootKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt'],
    );

const getAdditionalData = (credentialIdHex: WebauthnCredentialIdHex, context: string | undefined) =>
    new TextEncoder().encode(`${FORMAT_VERSION}:${credentialIdHex}:${context ?? ''}`);

export const createWebauthnPlatformEncryption = (
    deps: WebauthnPlatformEncryptionDeps,
): LockablePlatformEncryption => {
    let rootKeyPromise: Promise<Result<RootKey, EncryptionError>> | undefined;
    let cooldownUntil = 0;

    const evaluateRootKey = async (
        credentialIdHex: WebauthnCredentialIdHex,
    ): Promise<Result<RootKey, EncryptionError>> => {
        const prfResult = await deps.webauthnAuthenticator.evaluatePrf({
            credentialIdHex,
            saltHex: PRF_INPUT_HEX,
        });
        if (!prfResult.success) {
            return prfResult;
        }

        const secret = hexToBytes(prfResult.payload);
        if (secret === undefined || secret.length === 0) {
            return err(EncryptionUnavailable('The authenticator returned an invalid PRF output'));
        }

        const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveKey']);

        return ok({ key, credentialIdHex });
    };

    const createRootKey = async (
        ciphertextCredentialIdHex?: WebauthnCredentialIdHex,
    ): Promise<Result<RootKey, EncryptionError>> => {
        const storedCredentialIdHex = deps.credentialIdStorage.getCredentialId();
        if (storedCredentialIdHex !== null) {
            return evaluateRootKey(storedCredentialIdHex);
        }

        // The stored id is gone, e.g. with cleared local storage, but the passkey may still exist.
        if (ciphertextCredentialIdHex !== undefined) {
            const rootKeyResult = await evaluateRootKey(ciphertextCredentialIdHex);
            if (rootKeyResult.success) {
                deps.credentialIdStorage.setCredentialId(ciphertextCredentialIdHex);
            }

            return rootKeyResult;
        }

        const credentialResult = await deps.webauthnAuthenticator.createCredential();
        if (!credentialResult.success) {
            return credentialResult;
        }

        if (credentialResult.payload.isPrfEnabled === false) {
            return err(
                EncryptionUnavailable('The authenticator does not support the PRF extension'),
            );
        }

        const rootKeyResult = await evaluateRootKey(credentialResult.payload.credentialIdHex);
        if (rootKeyResult.success) {
            deps.credentialIdStorage.setCredentialId(credentialResult.payload.credentialIdHex);
        }

        return rootKeyResult;
    };

    // The passkey is asked once per session: the root key stays in memory, non-extractable.
    const getRootKey = async (
        ciphertextCredentialIdHex?: WebauthnCredentialIdHex,
        isRequestedByUser = false,
    ): Promise<Result<RootKey, EncryptionError>> => {
        if (rootKeyPromise === undefined && !isRequestedByUser && deps.now() < cooldownUntil) {
            return err(EncryptionLocked('The passkey was refused a moment ago'));
        }

        rootKeyPromise ??= createRootKey(ciphertextCredentialIdHex);
        const rootKeyResult = await rootKeyPromise;
        if (!rootKeyResult.success) {
            rootKeyPromise = undefined;
            cooldownUntil = deps.now() + PROMPT_COOLDOWN_MS;
        }

        return rootKeyResult;
    };

    const encrypt = async <T extends EncryptableBranded>({
        value,
        context,
    }: EncryptParams<T>): Promise<Result<EncryptedHex<T>, EncryptionError>> => {
        const rootKeyResult = await getRootKey();
        if (!rootKeyResult.success) {
            return rootKeyResult;
        }

        const { key: rootKey, credentialIdHex } = rootKeyResult.payload;
        const credentialIdLength = credentialIdHex.length / 2;
        const salt = getRandomBytes(KEY_SALT_LENGTH);
        const iv = getRandomBytes(IV_LENGTH);
        const messageKey = await deriveMessageKey({ rootKey, salt });
        const ciphertext = await crypto.subtle.encrypt(
            {
                name: 'AES-GCM',
                iv,
                additionalData: getAdditionalData(credentialIdHex, context),
            },
            messageKey,
            new TextEncoder().encode(value),
        );

        return ok(
            asEncryptedHex<T>(
                bytesToHex(
                    new Uint8Array([
                        FORMAT_VERSION,
                        credentialIdLength >> 8,
                        credentialIdLength & 0xff,
                    ]),
                ) +
                    credentialIdHex +
                    bytesToHex(salt) +
                    bytesToHex(iv) +
                    bytesToHex(new Uint8Array(ciphertext)),
            ),
        );
    };

    const decrypt = async <T extends EncryptableBranded>({
        value,
        context,
    }: DecryptParams<T>): Promise<Result<T, DecryptionError>> => {
        const parsed = parseCiphertext(value);
        if (parsed === undefined) {
            return err(DecryptionFailed());
        }

        const { credentialIdHex, salt, iv, ciphertext } = parsed;
        const storedCredentialIdHex = deps.credentialIdStorage.getCredentialId();
        // Another passkey encrypted the value, so asking the current one would only fail.
        if (storedCredentialIdHex !== null && storedCredentialIdHex !== credentialIdHex) {
            return err(DecryptionFailed());
        }

        const rootKeyResult = await getRootKey(credentialIdHex);
        if (!rootKeyResult.success) {
            return rootKeyResult;
        }

        const messageKey = await deriveMessageKey({ rootKey: rootKeyResult.payload.key, salt });

        let plaintext: ArrayBuffer;
        try {
            plaintext = await crypto.subtle.decrypt(
                {
                    name: 'AES-GCM',
                    iv,
                    additionalData: getAdditionalData(credentialIdHex, context),
                },
                messageKey,
                ciphertext,
            );
        } catch {
            return err(DecryptionFailed());
        }

        return ok(new TextDecoder().decode(plaintext) as T);
    };

    // The cooldown only spares the user prompts that nobody asked for, an unlock always asks.
    const unlock = async (): Promise<Result<void, EncryptionError>> => {
        const rootKeyResult = await getRootKey(undefined, true);

        return rootKeyResult.success ? ok(undefined) : rootKeyResult;
    };

    const lock = () => {
        rootKeyPromise = undefined;
    };

    return { encrypt, decrypt, unlock, lock };
};
