import { TrezorConnectDeeplink } from './index';

const initConnect = async () => {
    const connect = new TrezorConnectDeeplink();
    const deeplinkOpen = jest.fn();
    await connect.init({
        manifest: { appName: 'Test', appUrl: 'https://example.com', email: 'test@example.com' },
        deeplinkOpen,
        deeplinkCallbackUrl: 'https://example.com/callback',
    });

    // Calls a method and returns its promise with the callback url Suite opens to answer it.
    const callAndGetCallbackUrl = () => {
        const promise = connect.call({ method: 'getAddress', path: "m/44'/0'/0'/0/0" });
        const callbackUrl = new URL(
            new URL(deeplinkOpen.mock.lastCall?.[0]).searchParams.get('callback')!,
        );

        return { promise, callbackUrl };
    };

    return { connect, callAndGetCallbackUrl };
};

describe('TrezorConnectDeeplink', () => {
    it('answers a cancelled call in the Connect response shape', async () => {
        const { connect } = await initConnect();
        const promise = connect.call({ method: 'getAddress', path: "m/44'/0'/0'/0/0" });

        connect.cancel('user');

        await expect(promise).resolves.toEqual({
            id: expect.any(String),
            success: false,
            error: { code: 'Method_Cancel', message: 'user' },
        });
    });

    it('answers a call cancelled without a reason with the default message', async () => {
        const { connect } = await initConnect();
        const promise = connect.call({ method: 'getAddress', path: "m/44'/0'/0'/0/0" });

        connect.cancel();

        await expect(promise).resolves.toMatchObject({
            success: false,
            error: { code: 'Method_Cancel', message: 'Canceled' },
        });
    });

    it('answers pending calls in the Connect response shape when the deeplink has no id', async () => {
        const { connect } = await initConnect();
        const promise = connect.call({ method: 'getAddress', path: "m/44'/0'/0'/0/0" });

        connect.handleDeeplink('https://example.com/callback?response=%7B%7D');

        await expect(promise).resolves.toEqual({
            id: expect.any(String),
            success: false,
            error: { code: 'Method_InvalidParameter', message: 'Missing `id` parameter.' },
        });
    });

    it('answers a successful call with its payload', async () => {
        const { connect, callAndGetCallbackUrl } = await initConnect();
        const { promise, callbackUrl } = callAndGetCallbackUrl();
        const payload = { address: 'address' };

        callbackUrl.searchParams.set('response', JSON.stringify({ success: true, payload }));
        connect.handleDeeplink(callbackUrl.toString());

        await expect(promise).resolves.toEqual({ id: expect.any(String), success: true, payload });
    });

    it('answers a failed call with its error', async () => {
        const { connect, callAndGetCallbackUrl } = await initConnect();
        const { promise, callbackUrl } = callAndGetCallbackUrl();
        const error = { code: 'Failure_ActionCancelled', message: 'Action cancelled' };

        callbackUrl.searchParams.set('response', JSON.stringify({ success: false, error }));
        connect.handleDeeplink(callbackUrl.toString());

        await expect(promise).resolves.toEqual({ id: expect.any(String), success: false, error });
    });

    it.each([
        ['is missing', undefined, 'The provided url is missing `response` parameter.'],
        ['cannot be parsed', '{', 'Error parsing deeplink params.'],
    ])('answers a call whose response %s with an error', async (_, response, message) => {
        const { connect, callAndGetCallbackUrl } = await initConnect();
        const { promise, callbackUrl } = callAndGetCallbackUrl();

        if (response) callbackUrl.searchParams.set('response', response);
        connect.handleDeeplink(callbackUrl.toString());

        await expect(promise).resolves.toEqual({
            id: expect.any(String),
            success: false,
            error: { code: 'Method_InvalidParameter', message },
        });
    });
});
