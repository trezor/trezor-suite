import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect, { type CoinSymbol, ERRORS, UI_RESPONSE } from '@trezor/connect';

type CreateSolanaBlockhashRequestListenerParams = {
    callId: string;
    coin: CoinSymbol;
    identity?: string;
};

type SolanaBlockhashRequest = { requestId: string; callId?: string };

/**
 * Creates a listener of `UI_REQUESTS.REQUEST_SOLANA_BLOCKHASH` answering the solanaSignTransaction
 * call with the given callId with the latest blockhash from the backend.
 */
export const createSolanaBlockhashRequestListener =
    ({ callId, coin, identity }: CreateSolanaBlockhashRequestListenerParams) =>
    ({ requestId, callId: requestCallId }: SolanaBlockhashRequest) => {
        if (requestCallId !== callId) return;

        // Connect waits for the answer while holding the device, so even a rejection is answered.
        TrezorBlockchain.getInfo({ coin, identity })
            .then(response =>
                response.success
                    ? { success: true as const, payload: { blockhash: response.payload.blockHash } }
                    : response,
            )
            .catch(error => ({ success: false as const, error: ERRORS.serializeError(error) }))
            .then(payload =>
                TrezorConnect.uiResponse({
                    type: UI_RESPONSE.RECEIVE_SOLANA_BLOCKHASH,
                    payload,
                    requestId,
                }),
            );
    };
