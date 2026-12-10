import { asDeviceUniquePath } from '@trezor/connect-common';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import type { EthereumNetworkSymbol } from '@trezor/network-ethereum-types';
import {
    type PrecomposedTransactionFinal,
    type RbfTransactionParamsEthereum,
    type SignTransactionAccount,
    type SignTransactionDevice,
    type SignTransactionFormState,
    type WalletAccountTransaction,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type EthereumSignTransactionDeps,
    createEthereumSignTransaction,
} from './signEthereumTransaction';

const ethSymbol: EthereumNetworkSymbol = 'eth';

const ethAccount: SignTransactionAccount = {
    symbol: asNetworkSymbol(ethSymbol),
    networkType: 'ethereum',
    accountType: 'normal',
    deviceState: 'state@x:0',
    descriptor: asAccountDescriptor('0x1111111111111111111111111111111111111111'),
    path: "m/44'/60'/0'/0/0",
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
    fee: '420000',
    totalSpent: '420000',
    feeLimit: '21000',
    maxFeePerGas: '20',
    maxPriorityFeePerGas: '2',
    feePerByte: '20',
    bytes: 0,
    outputsPermutation: [],
    token: undefined,
};

type EvmTxOptions = {
    confirmed?: boolean;
};

const evmTx = (nonce: number, { confirmed = true }: EvmTxOptions = {}): WalletAccountTransaction =>
    ({
        txid: `0x${nonce}`,
        blockHeight: confirmed ? 100 : 0,
        descriptor: ethAccount.descriptor,
        details: {
            vin: [
                {
                    n: 0,
                    isAddress: true,
                    addresses: [ethAccount.descriptor],
                    isAccountOwned: true,
                },
            ],
            vout: [],
        },
        ethereumSpecific: {
            status: confirmed ? 1 : -1,
            nonce,
            gasLimit: 21000,
            gasUsed: confirmed ? 21000 : undefined,
            gasPrice: '0',
        },
    }) as unknown as WalletAccountTransaction;

const confirmedNonces = (count: number): WalletAccountTransaction[] =>
    Array.from({ length: count }, (_, i) => evmTx(i, { confirmed: true }));

const ethereumRbf = (ethereumNonce: number): RbfTransactionParamsEthereum => ({
    type: 'ethereum',
    txid: `0x${ethereumNonce}`,
    outputs: [],
    ethereumNonce,
    transactionData: '',
    gasPrice: '20',
    maxFeePerGas: '20',
    maxPriorityFeePerGas: '2',
});

const formState = (overrides?: Partial<SignTransactionFormState>): SignTransactionFormState => ({
    outputs: [{ address: '0xabc', amount: '0' }],
    ...overrides,
});

describe(createEthereumSignTransaction.name, () => {
    let getAccountInfo: ReturnType<
        typeof mock<
            ReturnType<EthereumSignTransactionDeps['getTrezorBlockchain']>['getAccountInfo']
        >
    >;
    let ethereumSignTransaction: ReturnType<
        typeof mock<
            ReturnType<EthereumSignTransactionDeps['getTrezorConnect']>['ethereumSignTransaction']
        >
    >;

    beforeEach(() => {
        getAccountInfo = mock<
            ReturnType<EthereumSignTransactionDeps['getTrezorBlockchain']>['getAccountInfo']
        >(() =>
            Promise.resolve({
                success: true,
                payload: { misc: { nonce: '6' } },
            } as any),
        );
        ethereumSignTransaction = mock<
            ReturnType<EthereumSignTransactionDeps['getTrezorConnect']>['ethereumSignTransaction']
        >(() =>
            Promise.resolve({
                success: true,
                payload: {
                    v: '0x1b',
                    r: '0x01',
                    s: '0x02',
                    serializedTx: '0xsigned',
                },
            }),
        );
        jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => jest.restoreAllMocks());

    const sign = (
        form: SignTransactionFormState,
        txs: readonly WalletAccountTransaction[] = confirmedNonces(6),
    ) => {
        const deps = createMockDeps<EthereumSignTransactionDeps>({
            getTrezorBlockchain: () => ({ getAccountInfo }),
            getTrezorConnect: () => ({ ethereumSignTransaction }),
            getIsAddressChunkified: () => false,
            getAccountTransactions: () => txs,
            storeResolvedEthereumNonce: () => {},
        });

        return createEthereumSignTransaction(deps)(ethSymbol, {
            formState: form,
            precomposedTransaction,
            selectedAccount: ethAccount,
            device,
        });
    };

    it('rejects a custom nonce below the confirmed nonce', async () => {
        // confirmed 0..5 -> confirmed nonce 6, next 6
        const result = await sign(formState({ ethereumNonce: '3' }));

        expect(result).toEqual({
            success: false,
            error: expect.objectContaining({
                error: 'sign-transaction-failed',
                message: expect.stringContaining('below the confirmed nonce'),
            }),
        });
        expect(ethereumSignTransaction).not.toHaveBeenCalled();
    });

    it('signs a custom nonce above the next expected one (gap allowed)', async () => {
        // confirmed 0..5 -> next 6; nonce 9 leaves a gap, which is now permitted (warned in the UI).
        const result = await sign(formState({ ethereumNonce: '9' }));

        expect(result).toEqual({ success: true, payload: { serializedTx: '0xsigned' } });
        expect(ethereumSignTransaction).toHaveBeenCalledTimes(1);
        expect(ethereumSignTransaction.mock.calls[0]?.[0].transaction.nonce).toBe('0x9');
    });

    it('signs with a valid custom nonce', async () => {
        const result = await sign(formState({ ethereumNonce: '6' }));

        expect(result).toEqual({ success: true, payload: { serializedTx: '0xsigned' } });
        expect(ethereumSignTransaction).toHaveBeenCalledTimes(1);
        expect(ethereumSignTransaction.mock.calls[0]?.[0].transaction.nonce).toBe('0x6');
    });

    it('uses the RBF nonce when rbfParams are set', async () => {
        const result = await sign(formState({ rbfParams: ethereumRbf(13) }), [
            ...confirmedNonces(6),
            evmTx(13, { confirmed: false }),
        ]);

        expect(result).toEqual({ success: true, payload: { serializedTx: '0xsigned' } });
        expect(ethereumSignTransaction.mock.calls[0]?.[0].transaction.nonce).toBe('0xd'); // 13
    });
});
