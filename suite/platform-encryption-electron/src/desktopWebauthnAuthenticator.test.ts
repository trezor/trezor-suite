import { createMockDeps } from '@trezor/dependency-injection';
import { ok } from '@trezor/type-utils';

import {
    type DesktopWebauthnAuthenticatorDeps,
    createDesktopWebauthnAuthenticator,
} from './desktopWebauthnAuthenticator';

const createDeps = (transport: 'native' | 'frame') =>
    createMockDeps<DesktopWebauthnAuthenticatorDeps>({
        desktopApi: {
            webauthnGetTransport: () => Promise.resolve(transport),
            webauthnIsAvailable: () => Promise.resolve(true),
            webauthnCreateCredential: null,
            webauthnEvaluatePrf: () => Promise.resolve(ok('native')),
        },
        frameWebauthnAuthenticator: {
            isAvailable: () => Promise.resolve(false),
            createCredential: null,
            evaluatePrf: () => Promise.resolve(ok('frame')),
        },
    });

const params = { credentialIdHex: 'abcd', saltHex: 'ff00' };

describe(createDesktopWebauthnAuthenticator.name, () => {
    it.each([
        ['native', true, 'native'],
        ['frame', false, 'frame'],
    ] as const)('uses the %s transport', async (transport, isAvailable, prfOutput) => {
        const authenticator = createDesktopWebauthnAuthenticator(createDeps(transport));

        expect(await authenticator.isAvailable()).toBe(isAvailable);
        expect(await authenticator.evaluatePrf(params)).toEqual(ok(prfOutput));
    });

    it('asks the main process for the transport only once', async () => {
        const deps = createDeps('native');
        const authenticator = createDesktopWebauthnAuthenticator(deps);

        await authenticator.isAvailable();
        await authenticator.evaluatePrf(params);

        expect(deps.desktopApi.webauthnGetTransport).toHaveBeenCalledTimes(1);
    });
});
