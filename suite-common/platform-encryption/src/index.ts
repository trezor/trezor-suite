export type {
    PlatformEncryption,
    EncryptedHex,
    EncryptableBranded,
    EncryptParams,
    DecryptParams,
    DecryptionError,
    EncryptionError,
} from './platformEncryption';
export {
    asEncryptedHex,
    EncryptionUnavailable,
    EncryptionLocked,
    DecryptionFailed,
} from './platformEncryption';
export { injectPlatformEncryption, type PlatformEncryptionDep } from './platformEncryption';
export type {
    WebauthnAuthenticator,
    WebauthnAuthenticatorDep,
    WebauthnCredential,
    WebauthnCredentialIdHex,
    EvaluateWebauthnPrfParams,
} from './webauthnAuthenticator';
export {
    asWebauthnCredentialIdHex,
    injectWebauthnAuthenticator,
    isWebauthnCredentialIdHex,
} from './webauthnAuthenticator';
export {
    asPlatformEncryptionStrategyId,
    createStrategyPlatformEncryption,
    type PlatformEncryptionStrategy,
    type PlatformEncryptionStrategyId,
    type StrategyPlatformEncryption,
    type StrategyPlatformEncryptionDeps,
} from './strategyPlatformEncryption';
export {
    isStorageRecord,
    parseStorageRecord,
    serializeStorageRecord,
    type StorageRecord,
} from './storageRecord';
