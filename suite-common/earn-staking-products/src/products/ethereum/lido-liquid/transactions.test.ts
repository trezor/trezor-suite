import { mockStakingTransaction } from '@suite-common/earn-staking-common/mocks';
import { getLidoDeployment } from '@trezor/network-ethereum-suite-common';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getEthereumLidoLiquidProductTransactions } from './transactions';

const deployment = getLidoDeployment(asNetworkSymbol('eth'))!;

it('tracks a pending Lido withdrawal and a parsed claim only on the withdrawal queue', () => {
    const withdrawal = mockStakingTransaction({
        txid: 'request',
        blockHeight: 0,
        ethereumSpecific: { status: -1, nonce: 6, gasLimit: 300_000, data: '0x19aa6257' },
    });
    const claim = mockStakingTransaction({
        txid: 'claim',
        ethereumSpecific: {
            status: 1,
            nonce: 5,
            gasLimit: 300_000,
            parsedData: { methodId: '0xE3AFE0A3', name: 'claimWithdrawals' },
        },
    });
    const output = (address: string) => ({
        ...withdrawal.details,
        vout: [{ n: 0, addresses: [address], isAddress: true, value: '0' }],
    });
    const queue = output(deployment.withdrawalQueue.toUpperCase());
    const transactions = [
        { ...withdrawal, details: queue },
        { ...withdrawal, txid: 'other', details: output(deployment.wstETHReferralStaker) },
        { ...claim, details: queue },
    ];

    expect(getEthereumLidoLiquidProductTransactions({ transactions, deployment })).toEqual({
        transactions: [
            { txid: 'request', operation: 'unstake' },
            { txid: 'claim', operation: 'withdraw' },
        ],
        pendingTransactions: [{ txid: 'request', operation: 'unstake' }],
    });
});
