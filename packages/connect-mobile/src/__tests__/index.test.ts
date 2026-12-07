import { TrezorConnectDeeplink } from '../index';

const initConnect = async () => {
    const connect = new TrezorConnectDeeplink();
    const deeplinkOpen = jest.fn();
    await connect.init({
        manifest: { appName: 'Test', appUrl: 'https://example.com', email: 'test@example.com' },
        deeplinkOpen,
        deeplinkCallbackUrl: 'https://example.com/callback',
    });

    return { connect, deeplinkOpen };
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
});
