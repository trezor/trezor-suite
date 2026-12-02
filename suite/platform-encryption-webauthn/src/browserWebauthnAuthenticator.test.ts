import { EncryptionUnavailable } from '@suite-common/platform-encryption';
import { createMockDeps } from '@trezor/dependency-injection';
import { err, ok } from '@trezor/type-utils';

import {
    type BrowserWebauthnAuthenticatorDeps,
    type WindowWebauthnDeps,
    createBrowserWebauthnAuthenticator,
    createNavigatorWebauthnDeps,
} from './browserWebauthnAuthenticator';

const createPublicKeyCredential = (extensionResults: AuthenticationExtensionsClientOutputs) =>
    ({
        type: 'public-key',
        id: 'credential',
        rawId: new Uint8Array([0xab, 0xcd]).buffer,
        getClientExtensionResults: () => extensionResults,
    }) as unknown as Credential;

const createDeps = () =>
    createMockDeps<BrowserWebauthnAuthenticatorDeps>({
        isWebauthnAvailable: () => true,
        getClientCapabilities: () => Promise.resolve({ 'extension:prf': true }),
        getRelyingPartyId: () => 'localhost',
        createCredential: () =>
            Promise.resolve(createPublicKeyCredential({ prf: { enabled: true } })),
        getCredential: () =>
            Promise.resolve(
                createPublicKeyCredential({
                    prf: { results: { first: new Uint8Array([1, 2]).buffer } },
                }),
            ),
    });

describe(createBrowserWebauthnAuthenticator.name, () => {
    it.each([
        ['supports PRF', true, () => Promise.resolve({ 'extension:prf': true }), true],
        ['does not support PRF', true, () => Promise.resolve({ 'extension:prf': false }), false],
        ['cannot report its capabilities', true, () => Promise.resolve(undefined), true],
        ['fails to report its capabilities', true, () => Promise.reject(new Error('x')), true],
        ['has no WebAuthn', false, () => Promise.resolve({ 'extension:prf': true }), false],
    ])(
        'reports the availability when the browser %s',
        async (_, isWebauthnAvailable, getClientCapabilities, expected) => {
            const deps = createDeps();
            deps.isWebauthnAvailable.mockReturnValue(isWebauthnAvailable);
            deps.getClientCapabilities.mockImplementation(getClientCapabilities);

            expect(await createBrowserWebauthnAuthenticator(deps).isAvailable()).toBe(expected);
        },
    );

    it('creates a credential with the PRF extension for the relying party', async () => {
        const deps = createDeps();

        const result = await createBrowserWebauthnAuthenticator(deps).createCredential();

        expect(result).toEqual(ok({ credentialIdHex: 'abcd', isPrfEnabled: true }));
        expect(deps.createCredential).toHaveBeenCalledWith(
            expect.objectContaining({
                publicKey: expect.objectContaining({
                    rp: expect.objectContaining({ id: 'localhost' }),
                    extensions: { prf: {} },
                }),
            }),
        );
    });

    it('evaluates the PRF with the given credential and salt', async () => {
        const deps = createDeps();

        const result = await createBrowserWebauthnAuthenticator(deps).evaluatePrf({
            credentialIdHex: 'abcd',
            saltHex: 'ff00',
        });

        expect(result).toEqual(ok('0102'));
        const options = deps.getCredential.mock.calls[0]?.[0];
        expect(options?.publicKey?.allowCredentials?.[0]?.id).toEqual(new Uint8Array([0xab, 0xcd]));
        expect(options?.publicKey?.extensions?.prf?.eval?.first).toEqual(
            new Uint8Array([0xff, 0x00]),
        );
    });

    it('reports a missing PRF output', async () => {
        const deps = createDeps();
        deps.getCredential.mockResolvedValue(createPublicKeyCredential({}));

        const result = await createBrowserWebauthnAuthenticator(deps).evaluatePrf({
            credentialIdHex: 'abcd',
            saltHex: 'ff00',
        });

        expect(result).toEqual(err(EncryptionUnavailable('The assertion carries no PRF output')));
    });

    it('reports a rejected request', async () => {
        const deps = createDeps();
        deps.createCredential.mockRejectedValue(new DOMException('denied', 'NotAllowedError'));

        const result = await createBrowserWebauthnAuthenticator(deps).createCredential();

        expect(result).toEqual(
            err(EncryptionUnavailable('Credential creation failed: NotAllowedError: denied')),
        );
    });

    it('does not call WebAuthn when it is unavailable', async () => {
        const deps = createMockDeps<BrowserWebauthnAuthenticatorDeps>({
            isWebauthnAvailable: () => false,
            getClientCapabilities: null,
            getRelyingPartyId: null,
            createCredential: null,
            getCredential: null,
        });

        const result = await createBrowserWebauthnAuthenticator(deps).createCredential();

        expect(result).toEqual(
            err(EncryptionUnavailable('WebAuthn is not available in this context')),
        );
    });

    it('rejects an invalid salt before calling WebAuthn', async () => {
        const deps = createDeps();

        const result = await createBrowserWebauthnAuthenticator(deps).evaluatePrf({
            credentialIdHex: 'abcd',
            saltHex: 'not hex',
        });

        expect(result).toEqual(err(EncryptionUnavailable('Invalid credential id or salt')));
        expect(deps.getCredential).not.toHaveBeenCalled();
    });
});

describe(createNavigatorWebauthnDeps.name, () => {
    const createWindow = (
        overrides: Partial<WindowWebauthnDeps['window']> = {},
    ): WindowWebauthnDeps['window'] => ({
        isSecureContext: true,
        location: { hostname: 'suite.trezor.io' } as Location,
        navigator: {
            credentials: {
                create: jest.fn(() => Promise.resolve(null)),
                get: jest.fn(() => Promise.resolve(null)),
            },
        },
        PublicKeyCredential: {
            getClientCapabilities: () => Promise.resolve({ 'extension:prf': true }),
        },
        ...overrides,
    });

    it.each([
        ['a secure context with WebAuthn', {}, true],
        ['an insecure context', { isSecureContext: false }, false],
        ['no PublicKeyCredential', { PublicKeyCredential: undefined }, false],
        ['no credentials container', { navigator: {} }, false],
    ])('reports WebAuthn in %s', (_, overrides, expected) => {
        const deps = createNavigatorWebauthnDeps({ window: createWindow(overrides) });

        expect(deps.isWebauthnAvailable()).toBe(expected);
    });

    it('reads the client capabilities, or nothing where the browser cannot report them', async () => {
        expect(
            await createNavigatorWebauthnDeps({ window: createWindow() }).getClientCapabilities(),
        ).toEqual({ 'extension:prf': true });
        expect(
            await createNavigatorWebauthnDeps({
                window: createWindow({ PublicKeyCredential: {} }),
            }).getClientCapabilities(),
        ).toBeUndefined();
    });

    it('uses the hostname as the relying party and the credentials container for requests', async () => {
        const window = createWindow();
        const deps = createNavigatorWebauthnDeps({ window });
        const options = { publicKey: {} } as CredentialCreationOptions;

        await deps.createCredential(options);
        await deps.getCredential(options);

        expect(deps.getRelyingPartyId()).toBe('suite.trezor.io');
        expect(window.navigator.credentials?.create).toHaveBeenCalledWith(options);
        expect(window.navigator.credentials?.get).toHaveBeenCalledWith(options);
    });
});
