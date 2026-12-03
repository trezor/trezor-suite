import { type Branded, type Result } from '@trezor/type-utils';

import { type EncryptionUnavailable } from './platformEncryption';

export type WebauthnCredentialIdHex = string & Branded<'WebauthnCredentialIdHex'>;
export const asWebauthnCredentialIdHex = (value: string) => value as WebauthnCredentialIdHex;
export const isWebauthnCredentialIdHex = (value: unknown): value is WebauthnCredentialIdHex =>
    typeof value === 'string' && /^(?:[0-9a-fA-F]{2})+$/.test(value);

export type WebauthnCredential = {
    credentialIdHex: WebauthnCredentialIdHex;
    /** Undefined when the authenticator does not report PRF support at creation. */
    isPrfEnabled: boolean | undefined;
};

export type EvaluateWebauthnPrfParams = {
    credentialIdHex: WebauthnCredentialIdHex;
    saltHex: string;
};

/** @serviceContract */
export type WebauthnAuthenticator = {
    /** Whether this authenticator can evaluate PRF here, checked without a prompt. */
    isAvailable: () => Promise<boolean>;

    createCredential: () => Promise<Result<WebauthnCredential, EncryptionUnavailable>>;

    evaluatePrf: (
        params: EvaluateWebauthnPrfParams,
    ) => Promise<Result<string, EncryptionUnavailable>>;
};

export type WebauthnAuthenticatorDep = { webauthnAuthenticator: WebauthnAuthenticator };

export const injectWebauthnAuthenticator = (services: any): WebauthnAuthenticatorDep => ({
    webauthnAuthenticator: services.webauthnAuthenticator,
});
