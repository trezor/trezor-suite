import { type DesktopApi } from '@suite/desktop-app-api';
import {
    EncryptionUnavailable,
    type WebauthnAuthenticator,
} from '@suite-common/platform-encryption';
import { err } from '@trezor/type-utils';

export type DesktopWebauthnAuthenticatorDeps = {
    desktopApi: Pick<
        DesktopApi,
        'webauthnGetTransport' | 'webauthnCreateCredential' | 'webauthnEvaluatePrf'
    >;
    frameWebauthnAuthenticator: WebauthnAuthenticator;
};

/**
 * Runs WebAuthn over the transport that the main process picks for this platform: the iframe,
 * shared with web, or on macOS the system passkey API, as Chromium's macOS passkeys ignore PRF.
 */
export const createDesktopWebauthnAuthenticator = (
    deps: DesktopWebauthnAuthenticatorDeps,
): WebauthnAuthenticator => {
    const nativeWebauthnAuthenticator: WebauthnAuthenticator = {
        isAvailable: () => Promise.resolve(true),
        createCredential: () => deps.desktopApi.webauthnCreateCredential(),
        evaluatePrf: params => deps.desktopApi.webauthnEvaluatePrf(params),
    };
    const unavailableWebauthnAuthenticator: WebauthnAuthenticator = {
        isAvailable: () => Promise.resolve(false),
        createCredential: () =>
            Promise.resolve(err(EncryptionUnavailable('No passkey transport on this platform'))),
        evaluatePrf: () =>
            Promise.resolve(err(EncryptionUnavailable('No passkey transport on this platform'))),
    };
    let authenticatorPromise: Promise<WebauthnAuthenticator> | undefined;

    const getAuthenticator = () => {
        authenticatorPromise ??= deps.desktopApi.webauthnGetTransport().then(transport => {
            switch (transport) {
                case 'native':
                    return nativeWebauthnAuthenticator;
                case 'frame':
                    return deps.frameWebauthnAuthenticator;
                default:
                    return unavailableWebauthnAuthenticator;
            }
        });

        return authenticatorPromise;
    };

    return {
        isAvailable: async () => (await getAuthenticator()).isAvailable(),
        createCredential: async () => (await getAuthenticator()).createCredential(),
        evaluatePrf: async params => (await getAuthenticator()).evaluatePrf(params),
    };
};
