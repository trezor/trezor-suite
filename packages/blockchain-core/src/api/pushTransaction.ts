import { PushTransaction } from '@trezor/connect-common';
import { ERRORS } from '@trezor/connect-common/src/constants';
import { Assert } from '@trezor/schema-utils';

import type { PostMessage } from '../backend/Blockchain';
import { initCoinBackend, isCustomBackend } from '../backend/BlockchainLink';
import { getBackendCoinInfo } from '../data/coinInfo';

export const pushTransaction = async (params: PushTransaction, postMessage: PostMessage) => {
    Assert(PushTransaction, params);
    const coinInfo = getBackendCoinInfo(params.coin);
    if (coinInfo.type === 'bitcoin' && !/^[0-9A-Fa-f]*$/.test(params.tx)) {
        throw ERRORS.TypedError('Method_InvalidParameter', 'Transaction must be hexadecimal');
    }
    const backend = await initCoinBackend(params, postMessage);
    const { tx } = params;
    // The Solana MEV relay is a path on Trezor's backend, which a custom RPC doesn't have.
    const isMevRelayUnavailable =
        coinInfo.blockchainLink?.type === 'solana' && isCustomBackend(coinInfo);
    const disableAlternativeRPC = isMevRelayUnavailable ? true : params.disableAlternativeRPC;
    const txid = await backend.pushTransaction({ hex: tx, disableAlternativeRPC });

    return { txid };
};
