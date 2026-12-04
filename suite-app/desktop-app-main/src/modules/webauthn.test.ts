import { WEBAUTHN_FRAME_ORIGIN } from '@suite/desktop-app-api';
import { type WebauthnAuthenticator } from '@suite-common/platform-encryption';
import { ok } from '@trezor/type-utils';

import { type WebauthnModuleDeps, initWebauthnModule } from './webauthn';
import {
    WEBAUTHN_FRAME_SCRIPT_PATH,
    type WebauthnFrameProtocolHandler,
} from '../libs/webauthn-frame';

type IpcHandler = (ipcEvent: never, params?: unknown) => unknown;

const FRAME_SCRIPT = 'console.log("frame")';

const setup = () => {
    const ipcHandlers = new Map<string, IpcHandler>();
    let httpHandler: WebauthnFrameProtocolHandler | undefined;

    const nativeWebauthnAuthenticator: jest.Mocked<WebauthnAuthenticator> = {
        isAvailable: jest.fn(() => Promise.resolve(true)),
        createCredential: jest.fn(),
        evaluatePrf: jest.fn(),
    };
    const onBeforeRequest = jest.fn();
    const passThroughHttpRequest = jest.fn((_request: Request) =>
        Promise.resolve(new Response('from the network')),
    );
    const readWebauthnFrameScript = jest.fn(() => Promise.resolve(FRAME_SCRIPT));
    const getWebauthnTransport = jest.fn(() => Promise.resolve('native' as const));

    initWebauthnModule({
        mainWindowProxy: { getInstance: () => undefined },
        interceptor: { onBeforeRequest },
        ipcMain: {
            handle: (channel: string, handler: IpcHandler) => {
                ipcHandlers.set(channel, handler);
            },
        },
        handleHttpRequests: (handler: WebauthnFrameProtocolHandler) => {
            httpHandler = handler;
        },
        passThroughHttpRequest,
        readWebauthnFrameScript,
        nativeWebauthnAuthenticator,
        getWebauthnTransport,
    } as unknown as WebauthnModuleDeps);

    const getIpcHandler = (channel: string) => {
        const handler = ipcHandlers.get(channel);
        if (handler === undefined) throw new Error(`${channel} handler was not registered`);

        return handler;
    };

    const handleHttpRequest = (url: string) => {
        if (httpHandler === undefined) throw new Error('The http handler was not set');

        return httpHandler(new Request(url));
    };

    return {
        ipcHandlers,
        getIpcHandler,
        handleHttpRequest,
        onBeforeRequest,
        passThroughHttpRequest,
        readWebauthnFrameScript,
        nativeWebauthnAuthenticator,
        getWebauthnTransport,
    };
};

describe('initWebauthnModule', () => {
    it('registers the WebAuthn IPC channels', () => {
        const { ipcHandlers } = setup();

        expect([...ipcHandlers.keys()].sort()).toEqual([
            'webauthn/activate-frame',
            'webauthn/create-credential',
            'webauthn/evaluate-prf',
            'webauthn/get-transport',
        ]);
    });

    it('guards the requests of the session', () => {
        const { onBeforeRequest } = setup();

        expect(onBeforeRequest).toHaveBeenCalledTimes(1);
        expect(onBeforeRequest).toHaveBeenCalledWith(expect.any(Function));
    });

    it('serves the frame script without touching the network', async () => {
        const { handleHttpRequest, passThroughHttpRequest } = setup();

        const response = await handleHttpRequest(
            `${WEBAUTHN_FRAME_ORIGIN}${WEBAUTHN_FRAME_SCRIPT_PATH}`,
        );

        expect(await response.text()).toBe(FRAME_SCRIPT);
        expect(passThroughHttpRequest).not.toHaveBeenCalled();
    });

    it('passes every other http request on to the network', async () => {
        const { handleHttpRequest, passThroughHttpRequest, readWebauthnFrameScript } = setup();

        const response = await handleHttpRequest('http://example.com/data');

        // Taking over the http scheme must not break the app's other http requests.
        expect(await response.text()).toBe('from the network');
        expect(passThroughHttpRequest).toHaveBeenCalledTimes(1);
        expect(passThroughHttpRequest.mock.calls[0]?.[0].url).toBe('http://example.com/data');
        expect(readWebauthnFrameScript).not.toHaveBeenCalled();
    });

    it('answers the transport from the given dependency', async () => {
        const { getIpcHandler } = setup();

        expect(await getIpcHandler('webauthn/get-transport')({} as never)).toBe('native');
    });

    it('creates a credential with the native authenticator', async () => {
        const { getIpcHandler, nativeWebauthnAuthenticator } = setup();
        const credential = ok({ credentialId: 'aa' });
        nativeWebauthnAuthenticator.createCredential.mockResolvedValue(credential as never);

        expect(await getIpcHandler('webauthn/create-credential')({} as never)).toBe(credential);
    });
});
