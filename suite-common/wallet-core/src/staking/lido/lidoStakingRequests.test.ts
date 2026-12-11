import { QueryClient, commonQueryKeys } from '@suite-common/react-query';
import { mockEthereumStakingAccount } from '@suite-common/wallet-types/mocks';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { getLidoDeployment } from '@trezor/network-ethereum-suite-common';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';

import { createFetchLidoWithdrawalBalances } from './lidoStakingRequests';

it('keeps an incomplete queue from replacing the last known balances after a failed read', async () => {
    const account = mockEthereumStakingAccount('none', {
        descriptor: asAccountDescriptor('0x0000000000000000000000000000000000000001'),
    });
    const deployment = getLidoDeployment(account.symbol)!;
    const client = new QueryClient();
    const fetchBalances = createFetchLidoWithdrawalBalances(client);
    const read = jest.spyOn(TrezorBlockchain, 'evmRpcCall').mockRejectedValue(new Error('offline'));

    try {
        client.setQueryData(commonQueryKeys.lidoWithdrawalRequests(account.key), {
            pendingRequests: [{ id: '1', amountOfStETH: '100' }],
            finalizedRequests: [],
        });

        await expect(
            fetchBalances({
                ...account,
                tokens: [
                    {
                        standard: 'ERC721',
                        contract: deployment.withdrawalQueue,
                        name: 'Lido withdrawal request',
                        symbol: 'unstETH',
                        decimals: 0,
                        ids: ['1', '2'],
                    },
                ],
            }),
        ).rejects.toThrow('offline');
    } finally {
        read.mockRestore();
        client.clear();
    }
});
