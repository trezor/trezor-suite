import { type DesktopApi } from '@suite/desktop-app-api';
import { type WebauthnAuthenticator } from '@suite-common/platform-encryption';

import { createDesktopApiWebauthnAuthenticator } from './desktopApiWebauthnAuthenticator';

export type DesktopWebauthnAuthenticatorDeps = {
    desktopApi: Pick<
        DesktopApi,
        | 'webauthnGetTransport'
        | 'webauthnIsAvailable'
        | 'webauthnCreateCredential'
        | 'webauthnEvaluatePrf'
    >;
    frameWebauthnAuthenticator: WebauthnAuthenticator;
};

/** Runs WebAuthn over the transport that the main process picks for this platform. */
export const createDesktopWebauthnAuthenticator = (
    deps: DesktopWebauthnAuthenticatorDeps,
): WebauthnAuthenticator => {
    const nativeWebauthnAuthenticator = createDesktopApiWebauthnAuthenticator(deps);
    let authenticatorPromise: Promise<WebauthnAuthenticator> | undefined;

    const getAuthenticator = () => {
        authenticatorPromise ??= deps.desktopApi
            .webauthnGetTransport()
            .then(transport =>
                transport === 'native'
                    ? nativeWebauthnAuthenticator
                    : deps.frameWebauthnAuthenticator,
            );

        return authenticatorPromise;
    };

    return {
        isAvailable: async () => (await getAuthenticator()).isAvailable(),
        createCredential: async () => (await getAuthenticator()).createCredential(),
        evaluatePrf: async params => (await getAuthenticator()).evaluatePrf(params),
    };
};
