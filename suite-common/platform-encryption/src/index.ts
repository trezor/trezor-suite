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
    EvaluateWebauthnPrfParams,
} from './webauthnAuthenticator';
export { injectWebauthnAuthenticator } from './webauthnAuthenticator';
export {
    createStrategyPlatformEncryption,
    type PlatformEncryptionStrategy,
    type StrategyPlatformEncryption,
    type StrategyPlatformEncryptionDeps,
} from './strategyPlatformEncryption';
export {
    isStorageRecord,
    parseStorageRecord,
    serializeStorageRecord,
    type StorageRecord,
} from './storageRecord';
