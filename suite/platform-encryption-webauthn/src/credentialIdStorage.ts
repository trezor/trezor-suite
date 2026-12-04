import {
    type WebauthnCredentialIdHex,
    isWebauthnCredentialIdHex,
} from '@suite-common/platform-encryption';

const CREDENTIAL_ID_STORAGE_KEY = 'trezor-suite-webauthn-credential-id';

export type StorageCredentialIdStorageDeps = {
    storage: Pick<Storage, 'getItem' | 'setItem'>;
};

/** @serviceContract */
export type WebauthnCredentialIdStorage = {
    getCredentialId: () => WebauthnCredentialIdHex | null;
    setCredentialId: (credentialIdHex: WebauthnCredentialIdHex) => void;
};

export const createStorageCredentialIdStorage = (
    deps: StorageCredentialIdStorageDeps,
): WebauthnCredentialIdStorage => ({
    getCredentialId: () => {
        const credentialIdHex = deps.storage.getItem(CREDENTIAL_ID_STORAGE_KEY);

        return isWebauthnCredentialIdHex(credentialIdHex) ? credentialIdHex : null;
    },
    setCredentialId: credentialIdHex =>
        deps.storage.setItem(CREDENTIAL_ID_STORAGE_KEY, credentialIdHex),
});
