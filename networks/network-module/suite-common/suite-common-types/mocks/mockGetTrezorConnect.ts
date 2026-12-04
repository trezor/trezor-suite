import type { GetTrezorConnect, TrezorConnectCoreMethods } from '@trezor/connect-common';

export const mockGetTrezorConnect: GetTrezorConnect<keyof TrezorConnectCoreMethods> = () => {
    throw new Error('Connect is not mocked for this test.');
};
