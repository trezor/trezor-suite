import type { NetworkSymbol } from '@suite-common/wallet-config';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import type { AccountBalanceHistory } from '@trezor/blockchain-link-types';

export type FetchAccountBalanceHistoryParams = {
    symbol: NetworkSymbol;
    descriptor: string;
    identity?: string;
    /** Unix seconds. */
    from: number;
    /** Unix seconds. */
    to: number;
};

export const fetchAccountBalanceHistory = async (
    { symbol, descriptor, identity, from, to }: FetchAccountBalanceHistoryParams,
    signal?: AbortSignal,
): Promise<AccountBalanceHistory[]> => {
    const response = await TrezorBlockchain.getAccountBalanceHistory(
        { coin: symbol, descriptor, identity, from, to, groupBy: 1 },
        { signal },
    );

    if (!response.success) {
        // The backend message can quote the descriptor, so only the code leaves this function.
        throw new Error(`Account balance history failed: ${response.error.code}`);
    }

    return response.payload;
};
