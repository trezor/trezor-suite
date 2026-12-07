import { TypedError } from '@trezor/connect-common/src/constants/errors';

import { TrezorBlockchain } from './TrezorBlockchain';
import { pushTransaction } from './api/pushTransaction';

jest.mock('./api/getInfo', () => ({ getInfo: () => new Promise(() => {}) }));
jest.mock('./api/pushTransaction');

describe('TrezorBlockchain', () => {
    it('fails a call with the reason of its aborted signal, without waiting for the backend', async () => {
        const reason = TypedError('Method_Cancel');

        await expect(
            TrezorBlockchain.getInfo({ coin: 'btc' }, { signal: AbortSignal.abort(reason) }),
        ).resolves.toEqual({
            success: false,
            error: { code: 'Method_Cancel', message: reason.message },
        });
    });

    it('preserves the message when the backend rejects a broadcast with text', async () => {
        const message = 'Transport unavailable';
        jest.mocked(pushTransaction).mockRejectedValueOnce(message);

        await expect(
            TrezorBlockchain.pushTransaction({ coin: 'eth', tx: '0xsigned' }),
        ).resolves.toEqual({
            success: false,
            error: { code: 'Failure_UnknownCode', message },
        });
    });

    it('uses the error code as the message when the backend rejects a broadcast without one', async () => {
        const code = 'Backend_Disconnected';
        jest.mocked(pushTransaction).mockRejectedValueOnce({ code });

        await expect(
            TrezorBlockchain.pushTransaction({ coin: 'eth', tx: '0xsigned' }),
        ).resolves.toEqual({
            success: false,
            error: { code, message: code },
        });
    });
});
