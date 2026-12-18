import { asDeviceUniquePath } from '@trezor/connect-common';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import {
    type PrecomposedTransactionFinal,
    type SignTransactionAccount,
    type SignTransactionDevice,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import type { TronNetworkSymbol } from '@trezor/network-tron-types';

import { type TronSignTransactionDeps, createTronSignTransaction } from './signTronTransaction';

const OWNER = 'TN3W4H6rK2ce4vX9YnFQHwKENnHjoxb3m9';
const COLD_RECIPIENT = 'TVDGpn4hCSzJ5nkHPLetk8KQBtwaTppnkr';
const trxSymbol: TronNetworkSymbol = 'trx';

const account: SignTransactionAccount = {
    symbol: asNetworkSymbol(trxSymbol),
    accountType: 'normal',
    deviceState: 'state@x:0',
    descriptor: asAccountDescriptor(OWNER),
    path: "m/44'/195'/0'/0/0",
};

const device: SignTransactionDevice = {
    path: asDeviceUniquePath('1'),
    instance: 0,
    useEmptyPassphrase: true,
};

const precomposedTransaction: PrecomposedTransactionFinal = {
    type: 'final',
    inputs: [],
    outputs: [],
    fee: '0',
    totalSpent: '0',
    feePerByte: '0',
    bytes: 0,
    outputsPermutation: [],
};

describe(createTronSignTransaction.name, () => {
    it.each([true, false])('passes chunkify=%s to tronSignTransaction', async chunkify => {
        const getInfo = mock<ReturnType<TronSignTransactionDeps['getTrezorBlockchain']>['getInfo']>(
            () =>
                Promise.resolve({
                    success: true,
                    payload: { blockHash: '00'.repeat(32), blockHeight: 1 },
                } as any),
        );
        const tronComposeTransaction = mock<
            ReturnType<TronSignTransactionDeps['getTrezorConnect']>['tronComposeTransaction']
        >(() =>
            Promise.resolve({
                success: true,
                payload: {
                    rawDataHex: '',
                    ref_block_bytes: '0001',
                    ref_block_hash: '0000000000000000',
                    expiration: 1,
                    timestamp: 0,
                    bandwidth: 300,
                },
            }),
        );
        const tronSignTransaction = mock<
            ReturnType<TronSignTransactionDeps['getTrezorConnect']>['tronSignTransaction']
        >(() =>
            Promise.resolve({
                success: true,
                payload: { signature: 'signature', serializedTx: 'serialized' },
            }),
        );
        const deps = createMockDeps<TronSignTransactionDeps>({
            getTrezorBlockchain: () => ({ getInfo }),
            getTrezorConnect: () => ({ tronComposeTransaction, tronSignTransaction }),
            getIsAddressChunkified: () => chunkify,
        });

        const result = await createTronSignTransaction(deps)(trxSymbol, {
            formState: { outputs: [{ address: COLD_RECIPIENT, amount: '1' }] },
            precomposedTransaction,
            selectedAccount: account,
            device,
        });

        expect(result).toEqual({ success: true, payload: { serializedTx: 'serialized' } });
        expect(tronSignTransaction).toHaveBeenCalledWith(expect.objectContaining({ chunkify }));
    });

    it('preserves the Tron signing error shape without errorCode', async () => {
        const getInfo = mock<ReturnType<TronSignTransactionDeps['getTrezorBlockchain']>['getInfo']>(
            () =>
                Promise.resolve({
                    success: true,
                    payload: { blockHash: '00'.repeat(32), blockHeight: 1 },
                } as any),
        );
        const tronComposeTransaction = mock<
            ReturnType<TronSignTransactionDeps['getTrezorConnect']>['tronComposeTransaction']
        >(() =>
            Promise.resolve({
                success: true,
                payload: {
                    rawDataHex: '',
                    ref_block_bytes: '0001',
                    ref_block_hash: '0000000000000000',
                    expiration: 1,
                    timestamp: 0,
                    bandwidth: 300,
                },
            }),
        );
        const tronSignTransaction = mock<
            ReturnType<TronSignTransactionDeps['getTrezorConnect']>['tronSignTransaction']
        >(() =>
            Promise.resolve({
                success: false,
                error: { code: 'Failure_ActionCancelled', message: 'Cancelled' },
            } as any),
        );
        const deps = createMockDeps<TronSignTransactionDeps>({
            getTrezorBlockchain: () => ({ getInfo }),
            getTrezorConnect: () => ({ tronComposeTransaction, tronSignTransaction }),
            getIsAddressChunkified: () => false,
        });

        const result = await createTronSignTransaction(deps)(trxSymbol, {
            formState: { outputs: [{ address: COLD_RECIPIENT, amount: '1' }] },
            precomposedTransaction,
            selectedAccount: account,
            device,
        });

        expect(result).toEqual({
            success: false,
            error: {
                error: 'sign-transaction-failed',
                message: 'Cancelled',
            },
        });
    });
});
