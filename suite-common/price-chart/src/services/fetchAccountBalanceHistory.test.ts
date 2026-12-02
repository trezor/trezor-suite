import { asNetworkSymbol } from '@suite-common/wallet-config';
import { TrezorBlockchain } from '@trezor/blockchain-core';

import { fetchAccountBalanceHistory } from './fetchAccountBalanceHistory';

jest.mock('@trezor/blockchain-core', () => ({
    TrezorBlockchain: { getAccountBalanceHistory: jest.fn() },
}));

const PARAMS = {
    symbol: asNetworkSymbol('btc'),
    descriptor: 'xpub-test',
    from: 1000,
    to: 2000,
};

describe('fetchAccountBalanceHistory', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('returns the account balance movements', async () => {
        const movements = [{ time: 1500, txs: 1, received: '100', sent: '0', rates: {} }];
        jest.mocked(TrezorBlockchain.getAccountBalanceHistory).mockResolvedValue({
            success: true,
            payload: movements,
        });

        expect(await fetchAccountBalanceHistory(PARAMS)).toEqual(movements);
        expect(TrezorBlockchain.getAccountBalanceHistory).toHaveBeenCalledWith(
            expect.objectContaining({ coin: 'btc', from: 1000, to: 2000, groupBy: 1 }),
            { signal: undefined },
        );
    });

    it('throws without the backend message', async () => {
        jest.mocked(TrezorBlockchain.getAccountBalanceHistory).mockResolvedValue({
            success: false,
            error: { code: 'Backend_Error', message: 'invalid xpub-test' },
        });

        await expect(fetchAccountBalanceHistory(PARAMS)).rejects.toThrow(
            'Account balance history failed: Backend_Error',
        );
    });
});
