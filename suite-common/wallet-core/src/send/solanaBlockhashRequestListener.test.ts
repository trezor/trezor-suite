import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect, { UI_RESPONSE } from '@trezor/connect';
import { asCoinSymbol } from '@trezor/connect-common';
import { createDeferred } from '@trezor/utils';

import { createSolanaBlockhashRequestListener } from './solanaBlockhashRequestListener';

jest.mock('@trezor/connect', () => {
    const actual = jest.requireActual('@trezor/connect');

    return {
        ...actual,
        __esModule: true,
        default: { ...actual.default, uiResponse: jest.fn() },
    };
});
jest.mock('@trezor/blockchain-core', () => ({
    TrezorBlockchain: { getInfo: jest.fn() },
}));

const getInfo = jest.mocked(TrezorBlockchain.getInfo);

const CALL_ID = 'sign-call';
const REQUEST_ID = 'request-id';
const BLOCKHASH = 'EkSnNWid2cvwEVnVx9aBqawnmiCNiDgp3gUdkDPTKN1N';
const coin = asCoinSymbol('sol');

// Lets the listener answer a request of the given call and resolves once it has answered.
const requestBlockhash = async (callId = CALL_ID) => {
    const answered = createDeferred();
    jest.mocked(TrezorConnect.uiResponse).mockImplementation(() => answered.resolve());
    const onRequest = createSolanaBlockhashRequestListener({
        callId: CALL_ID,
        coin,
        identity: 'identity',
    });

    onRequest({ requestId: REQUEST_ID, callId });
    if (callId === CALL_ID) await answered.promise;
};

describe(createSolanaBlockhashRequestListener.name, () => {
    afterEach(() => {
        jest.resetAllMocks();
    });

    it('answers with the latest blockhash of the backend', async () => {
        getInfo.mockResolvedValue({
            success: true,
            payload: { blockHash: BLOCKHASH, blockHeight: 1 },
        } as Awaited<ReturnType<typeof TrezorBlockchain.getInfo>>);

        await requestBlockhash();

        expect(getInfo).toHaveBeenCalledWith({ coin, identity: 'identity' });
        expect(TrezorConnect.uiResponse).toHaveBeenCalledWith({
            type: UI_RESPONSE.RECEIVE_SOLANA_BLOCKHASH,
            payload: { success: true, payload: { blockhash: BLOCKHASH } },
            requestId: REQUEST_ID,
        });
    });

    it('answers with the error when the backend fails', async () => {
        getInfo.mockRejectedValue(new Error('Backend unreachable'));

        await requestBlockhash();

        expect(TrezorConnect.uiResponse).toHaveBeenCalledWith({
            type: UI_RESPONSE.RECEIVE_SOLANA_BLOCKHASH,
            payload: {
                success: false,
                error: expect.objectContaining({ message: 'Backend unreachable' }),
            },
            requestId: REQUEST_ID,
        });
    });

    it('ignores the request of another call', async () => {
        await requestBlockhash('another-call');

        expect(getInfo).not.toHaveBeenCalled();
        expect(TrezorConnect.uiResponse).not.toHaveBeenCalled();
    });
});
