import { createDeferred } from '@trezor/utils';

import { type ConnectImpl, TrezorConnectDynamic } from './dynamic';
import { ERRORS } from '../constants';
import type { CallMethodPayload } from '../events';
import type { ConnectDynamicSettings } from '../types';

const settings: ConnectDynamicSettings = {
    manifest: { appName: 'Test app', appUrl: 'https://example.com', email: 'test@example.com' },
    coreMode: 'auto',
};

const payload: CallMethodPayload = { method: 'getFeatures' };

const desktopResponse = { success: true, payload: 'core-in-suite-desktop' };
const webResponse = { success: true, payload: 'core-in-suite-web' };

const mockConnectImpl = (init: ConnectImpl['init'], call: ConnectImpl['call']) =>
    ({
        init: jest.fn(init),
        call: jest.fn(call),
        cancel: jest.fn(),
        dispose: jest.fn(),
    }) satisfies ConnectImpl;

const setup = () => {
    let isDesktopRunning = false;

    const desktop = mockConnectImpl(
        () =>
            isDesktopRunning
                ? Promise.resolve()
                : Promise.reject(ERRORS.TypedError('Desktop_ConnectionMissing')),
        () => Promise.resolve(desktopResponse),
    );
    const web = mockConnectImpl(
        () => Promise.resolve(),
        () => Promise.resolve(webResponse),
    );
    const connect = new TrezorConnectDynamic({
        implementations: { 'core-in-suite-desktop': desktop, 'core-in-suite-web': web },
    });

    return {
        connect,
        desktop,
        web,
        startDesktop: () => {
            isDesktopRunning = true;
        },
    };
};

describe('TrezorConnectDynamic', () => {
    it('switches back to Suite desktop after overlapping calls on Suite Web', async () => {
        const { connect, desktop, web, startDesktop } = setup();
        await connect.init(settings);

        const firstCallReached = createDeferred();
        const firstCallResponse = createDeferred<typeof webResponse>();
        web.call.mockImplementationOnce(() => {
            firstCallReached.resolve();

            return firstCallResponse.promise;
        });

        const firstCall = connect.call(payload);
        await firstCallReached.promise;
        const secondCall = connect.call(payload);
        firstCallResponse.resolve(webResponse);

        await expect(Promise.all([firstCall, secondCall])).resolves.toEqual([
            webResponse,
            webResponse,
        ]);

        startDesktop();

        await expect(connect.call(payload)).resolves.toEqual(desktopResponse);
        expect(desktop.call).toHaveBeenCalledTimes(1);
    });

    it('tries to switch back to Suite desktop only once for simultaneous calls', async () => {
        const { connect, desktop } = setup();
        await connect.init(settings);
        desktop.init.mockClear();

        await expect(Promise.all([connect.call(payload), connect.call(payload)])).resolves.toEqual([
            webResponse,
            webResponse,
        ]);

        expect(desktop.init).toHaveBeenCalledTimes(1);
    });

    it('sends simultaneous calls to Suite desktop in their order after it starts again', async () => {
        const { connect, desktop, web, startDesktop } = setup();
        await connect.init(settings);
        startDesktop();

        const calls: CallMethodPayload[] = [
            { method: 'getFeatures' },
            { method: 'getDeviceState' },
        ];
        await Promise.all(calls.map(call => connect.call(call)));

        expect(desktop.call.mock.calls).toEqual(calls.map(call => [call]));
        expect(web.call).not.toHaveBeenCalled();
    });

    it('switches back to Suite desktop after a call that outlived dispose and init', async () => {
        const { connect, web, startDesktop } = setup();
        await connect.init(settings);

        const pendingCallReached = createDeferred();
        const pendingCallResponse = createDeferred<typeof webResponse>();
        web.call.mockImplementationOnce(() => {
            pendingCallReached.resolve();

            return pendingCallResponse.promise;
        });

        const pendingCall = connect.call(payload);
        await pendingCallReached.promise;
        await connect.dispose();
        await connect.init(settings);
        pendingCallResponse.resolve(webResponse);
        await pendingCall;

        startDesktop();

        await expect(connect.call(payload)).resolves.toEqual(desktopResponse);
    });
});
