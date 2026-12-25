import fetch from 'cross-fetch';

import * as ERRORS from '../errors';
import { Session } from '../types';
import { BridgeTransport } from './bridge';

jest.mock('cross-fetch');

const SESSION = Session('1');

// `/read` stays pending until its request is closed.
const mockBridge = (abortResponse: { status: number; body: Record<string, unknown> }) => {
    const onReadClosed = jest.fn();
    jest.mocked(fetch).mockImplementation((url, init) => {
        if (String(url).endsWith(`/abort/${SESSION}`)) {
            return Promise.resolve(
                new Response(JSON.stringify(abortResponse.body), { status: abortResponse.status }),
            );
        }

        return new Promise((_, reject) => {
            init?.signal?.addEventListener('abort', () => {
                onReadClosed();
                reject(new Error('Aborted'));
            });
        });
    });

    return { onReadClosed };
};

const abortPendingReceive = async () => {
    const transport = new BridgeTransport({ id: 'test' });
    const abortController = new AbortController();
    const receive = transport.receive({ session: SESSION, signal: abortController.signal });
    abortController.abort();
    const result = await receive;
    // let the `/abort` response be processed
    await new Promise(resolve => setTimeout(resolve, 0));

    return result;
};

describe('BridgeTransport abort', () => {
    afterEach(() => {
        jest.mocked(fetch).mockReset();
    });

    it('aborts the pending request on the server', async () => {
        const { onReadClosed } = mockBridge({ status: 200, body: { success: true } });

        const result = await abortPendingReceive();

        expect(result).toMatchObject({
            success: false,
            error: { code: ERRORS.ABORTED_BY_SIGNAL },
        });
        expect(fetch).toHaveBeenCalledWith(
            `http://127.0.0.1:21328/abort/${SESSION}`,
            expect.objectContaining({ method: 'POST' }),
        );
        expect(onReadClosed).not.toHaveBeenCalled();
    });

    it('closes the pending request when the server fails to abort it', async () => {
        const { onReadClosed } = mockBridge({
            status: 400,
            body: { error: ERRORS.SESSION_NOT_FOUND },
        });

        await abortPendingReceive();

        expect(onReadClosed).toHaveBeenCalledTimes(1);
    });
});
