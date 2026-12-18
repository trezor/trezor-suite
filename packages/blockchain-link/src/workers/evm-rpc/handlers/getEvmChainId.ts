import { createPublicClient, http, webSocket } from 'viem';

import { CustomError, RESPONSES } from '@trezor/blockchain-link-types';
import type { MessageTypes, ResponseTypes as Responses } from '@trezor/blockchain-link-types';

import type { Request } from '../types';
import { getTransportType } from '../utils/transportType';

const TIMEOUT_MS = 5000;

const getChainIdOverHttp = (url: string) =>
    createPublicClient({ transport: http(url, { timeout: TIMEOUT_MS }) }).getChainId();

// viem shares one socket among clients with the same URL, keepAlive and reconnect. Backends keep
// both on, so with both off the check gets a socket it can close without cutting off a backend.
const getChainIdOverWebSocket = async (url: string) => {
    const client = createPublicClient({
        transport: webSocket(url, { timeout: TIMEOUT_MS, keepAlive: false, reconnect: false }),
    });
    const rpcClient = await client.transport.getRpcClient();

    try {
        return await client.getChainId();
    } finally {
        rpcClient.close();
    }
};

export const getEvmChainId = async (
    request: Request<MessageTypes.GetEvmChainId>,
): Promise<Responses.GetEvmChainId> => {
    const { url } = request.payload;

    const transportType = getTransportType(url);

    if (!transportType) {
        throw new CustomError('invalid_param', 'Invalid URL');
    }

    const chainId =
        transportType === webSocket
            ? await getChainIdOverWebSocket(url)
            : await getChainIdOverHttp(url);

    return {
        type: RESPONSES.GET_EVM_CHAIN_ID,
        payload: chainId,
    };
};
