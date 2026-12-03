export {
    WEBAUTHN_STRATEGY_ID,
    createWebauthnPlatformEncryption,
    type LockablePlatformEncryption,
    type WebauthnPlatformEncryptionDeps,
} from './webauthnPlatformEncryption';
export {
    createStorageCredentialIdStorage,
    type StorageCredentialIdStorageDeps,
    type WebauthnCredentialIdStorage,
} from './credentialIdStorage';
export {
    createBrowserWebauthnAuthenticator,
    createNavigatorWebauthnDeps,
    type BrowserWebauthnAuthenticatorDeps,
    type WindowWebauthnDeps,
} from './browserWebauthnAuthenticator';
export {
    createFrameWebauthnAuthenticator,
    createIframeWebauthnDeps,
    type FrameWebauthnAuthenticatorDeps,
} from './frameWebauthnAuthenticator';
export {
    createWindowFrameHostDeps,
    startWebauthnFrameHost,
    type WebauthnFrameHostDeps,
} from './webauthnFrameHost';
export { isHex } from './webauthnFrameMessages';
