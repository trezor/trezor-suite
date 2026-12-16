import type { MessageTypes } from '@trezor/blockchain-link-types';
import { CustomError, RESPONSES } from '@trezor/blockchain-link-types';
import solana from '@trezor/network-solana/runtime';

import type { Request } from '../types';
import { getUserAgent } from '../utils';

export const pushTransaction = async (
    request: Request<MessageTypes.PushTransaction>,
    isTestnet: boolean,
) => {
    const { hex, disableAlternativeRPC } = request.payload;
    const rawTx = hex.startsWith('0x') ? hex.slice(2) : hex;
    const api = await request.connect();
    const { sendAndConfirmTransaction, getMevRelayApi, SolanaPushError } = await solana();

    // Opt-in only: callers that predate MEV protection omit the flag and keep the regular RPC.
    // The relay serves mainnet only.
    const isMevRelayUsed = disableAlternativeRPC === false && !isTestnet;
    const broadcastApi = isMevRelayUsed ? getMevRelayApi(api, getUserAgent()) : api;

    const signature = await sendAndConfirmTransaction(rawTx, api, broadcastApi).catch(error => {
        // The worker forwards the code of a CustomError alone, which tells the caller what happened.
        if (error instanceof SolanaPushError) {
            throw new CustomError(error.code, error.message);
        }

        throw error;
    });

    return {
        type: RESPONSES.PUSH_TRANSACTION,
        payload: signature,
    } as const;
};
