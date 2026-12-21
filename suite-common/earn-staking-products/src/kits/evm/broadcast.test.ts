import {
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    type StakingTransaction,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockSignedStakingStep,
    mockStakingAccount,
    mockStakingFeeLevels,
    mockStakingFinalFeeLevel,
    mockStakingTransaction,
} from '@suite-common/earn-staking-common/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { getEvmTransactionHash } from '@trezor/network-ethereum-suite-common';
import { err, ok } from '@trezor/type-utils';

import { broadcastEvmTransaction } from './broadcast';
import { type EvmKitBlockchainDep, type EvmUnsignedTx } from './types';

const POOL = '0xD523794C879D9eC028960a231F866758e405bE34';
const DATA = '0x3a29dbae0000000000000000000000000000000000000000000000000000000000000001';
const TXID = '0x9f1c5d4c2a4e3f7b6c8d9e0f1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d';

const account = mockStakingAccount();
const unsignedTx: EvmUnsignedTx = {
    to: POOL,
    data: DATA,
    value: stakingAmountSchema.parse('1000000000000000000'),
    chainId: 1,
};
const composedStep = mockComposedStakingStep({
    unsignedTx,
    feeLevels: mockStakingFeeLevels({
        normal: mockStakingFinalFeeLevel({
            fee: stakingAmountSchema.parse('1092000000000000'),
            feePerUnit: '2.1',
            feeLimit: '520000',
            extras: { estimatedFeeLimit: '520000', maxFeePerGas: '2.1', maxPriorityFeePerGas: '1' },
        }),
        custom: mockStakingFinalFeeLevel({
            fee: stakingAmountSchema.parse('10400000000000000'),
            feePerUnit: '20',
            feeLimit: '600000',
            extras: { estimatedFeeLimit: '520000' },
        }),
    }),
});
const signedStep = mockSignedStakingStep({ details: { kind: 'ethereum', nonce: '8' } });

type PushTransaction = TrezorBlockchainApi['pushTransaction'];

const createDeps = (
    pushTransaction: PushTransaction = () => Promise.resolve(ok({ txid: TXID })),
) => {
    const blockchain = {
        estimateFee: mockNotExpected<TrezorBlockchainApi['estimateFee']>('estimateFee'),
        getAccountInfo: mockNotExpected<TrezorBlockchainApi['getAccountInfo']>('getAccountInfo'),
        pushTransaction: mock<PushTransaction>(pushTransaction),
    };

    return {
        ...createMockDeps<EvmKitBlockchainDep>({ getTrezorBlockchain: () => blockchain }),
        blockchain,
    };
};

const broadcast = (
    deps = createDeps(),
    overrides: Partial<Parameters<typeof broadcastEvmTransaction>[0]> = {},
) =>
    broadcastEvmTransaction(
        {
            account,
            composedStep,
            feeLevel: 'normal',
            signedStep,
            isMevProtectionEnabled: true,
            transactions: [],
            ...overrides,
        },
        deps,
    );

describe('broadcastEvmTransaction', () => {
    it('pushes the signed transaction with the account identity and returns the placeholder', async () => {
        const deps = createDeps();

        const result = await broadcast(deps);

        expect(deps.blockchain.pushTransaction).toHaveBeenCalledWith({
            tx: signedStep.serializedTx,
            coin: 'eth',
            identity: account.deviceState,
            disableAlternativeRPC: false,
        });
        expect(result).toEqual({
            txid: TXID,
            pendingTransaction: {
                type: 'sent',
                amount: unsignedTx.value,
                fee: '1092000000000000',
                targets: [{ n: 0, addresses: [POOL], isAddress: true, amount: unsignedTx.value }],
                tokens: [],
                internalTransfers: [],
                ethereumSpecific: {
                    status: -1,
                    nonce: 8,
                    gasLimit: 520_000,
                    gasPrice: undefined,
                    maxFeePerGas: '2100000000',
                    maxPriorityFeePerGas: '1000000000',
                    data: DATA,
                },
                details: {
                    vin: [
                        {
                            n: 0,
                            addresses: [account.descriptor],
                            isAddress: true,
                            isOwn: true,
                            isAccountOwned: true,
                        },
                    ],
                    vout: [{ value: unsignedTx.value, n: 0, addresses: [POOL], isAddress: true }],
                    size: 0,
                    totalInput: '0',
                    totalOutput: unsignedTx.value,
                },
            },
        });
    });

    it('keeps the alternative RPC off without the MEV protection', async () => {
        const deps = createDeps();

        await broadcast(deps, { isMevProtectionEnabled: false });

        expect(deps.blockchain.pushTransaction).toHaveBeenCalledWith(
            expect.objectContaining({ disableAlternativeRPC: true }),
        );
    });

    it('prices the placeholder of a legacy level by its gas price, at its own gas limit', async () => {
        const { pendingTransaction } = await broadcast(createDeps(), { feeLevel: 'custom' });

        expect(pendingTransaction?.ethereumSpecific).toMatchObject({
            gasLimit: 600_000,
            gasPrice: '20000000000',
            maxFeePerGas: undefined,
            maxPriorityFeePerGas: undefined,
        });
    });

    it.each([
        { message: '-32000: nonce too low', code: STAKING_PRODUCT_ERROR_CODES.nonceTooLow },
        {
            message: 'replacement transaction underpriced',
            code: STAKING_PRODUCT_ERROR_CODES.replacementUnderpriced,
        },
        {
            message: 'insufficient funds for gas * price + value',
            code: STAKING_PRODUCT_ERROR_CODES.insufficientBalance,
        },
    ])(
        'fails the broadcast with its own code when the node says $message',
        async ({ message, code }) => {
            await expect(
                broadcast(
                    createDeps(() =>
                        Promise.resolve(err({ code: 'Failure_UnknownCode', message })),
                    ),
                ),
            ).rejects.toEqual(new StakingAdapterError(code));
        },
    );

    it('succeeds under the hash of the signed bytes when the node already holds them', async () => {
        const result = await broadcast(
            createDeps(() =>
                Promise.resolve(err({ code: 'Failure_UnknownCode', message: 'already known' })),
            ),
        );

        expect(result.txid).toBe(getEvmTransactionHash(signedStep.serializedTx));
        expect(result.pendingTransaction).toMatchObject({ type: 'sent' });
    });

    describe('after a push whose reply was lost', () => {
        const signedTxid = getEvmTransactionHash(signedStep.serializedTx);

        const historyTransaction = (overrides: Partial<StakingTransaction>) =>
            mockStakingTransaction({
                txid: signedTxid,
                ethereumSpecific: { status: 1, nonce: 8, gasLimit: 520_000 },
                ...overrides,
            });

        // Another transaction the account signed, at the nonce the step was signed with unless
        // said otherwise.
        const ownTransaction = (overrides: Partial<StakingTransaction>) =>
            historyTransaction({
                txid: TXID,
                details: {
                    vin: [{ n: 0, isAddress: true, addresses: [account.descriptor] }],
                    vout: [],
                    size: 0,
                    totalInput: '0',
                    totalOutput: '0',
                },
                ...overrides,
            });

        it.each([
            { name: 'pending', transaction: historyTransaction({ blockHeight: -1 }) },
            { name: 'mined', transaction: historyTransaction({ blockHeight: 21_000_000 }) },
            {
                name: 'reported in upper case',
                transaction: historyTransaction({ txid: signedTxid.toUpperCase() }),
            },
        ])(
            'succeeds without pushing again once the account holds it, $name',
            async ({ transaction }) => {
                const deps = createDeps(mockNotExpected<PushTransaction>('pushTransaction'));

                await expect(broadcast(deps, { transactions: [transaction] })).resolves.toEqual({
                    txid: signedTxid,
                    pendingTransaction: null,
                });
            },
        );

        // The step drops the signature: signing again is the way out, on the refreshed account.
        it('fails without pushing again a transaction that mined and failed', async () => {
            const deps = createDeps(mockNotExpected<PushTransaction>('pushTransaction'));

            await expect(
                broadcast(deps, {
                    transactions: [
                        historyTransaction({
                            type: 'failed',
                            ethereumSpecific: { status: 0, nonce: 8, gasLimit: 520_000 },
                        }),
                    ],
                }),
            ).rejects.toMatchObject({
                code: STAKING_PRODUCT_ERROR_CODES.transactionFailed,
                isAccountStale: true,
            });
        });

        it.each([
            { name: 'pending', transaction: ownTransaction({ blockHeight: -1 }) },
            { name: 'mined', transaction: ownTransaction({ blockHeight: 21_000_000 }) },
            {
                name: 'mined and failed',
                transaction: ownTransaction({
                    type: 'failed',
                    blockHeight: 21_000_000,
                    ethereumSpecific: { status: 0, nonce: 8, gasLimit: 520_000 },
                }),
            },
        ])(
            'refuses to push once another own transaction took the nonce, $name',
            async ({ transaction }) => {
                const deps = createDeps(mockNotExpected<PushTransaction>('pushTransaction'));

                await expect(
                    broadcast(deps, { transactions: [transaction] }),
                ).rejects.toMatchObject({
                    code: STAKING_PRODUCT_ERROR_CODES.nonceOccupied,
                    isAccountStale: true,
                });
            },
        );

        it("pushes beside a stranger's transaction at the same nonce, and an own one at another", async () => {
            const deps = createDeps();

            await broadcast(deps, {
                transactions: [
                    historyTransaction({ txid: TXID }),
                    ownTransaction({
                        txid: `${TXID}7`,
                        blockHeight: -1,
                        ethereumSpecific: { status: -1, nonce: 7, gasLimit: 21_000 },
                    }),
                ],
            });

            expect(deps.blockchain.pushTransaction).toHaveBeenCalledTimes(1);
        });
    });

    it('fails the broadcast with the backend code', async () => {
        await expect(
            broadcast(
                createDeps(() =>
                    Promise.resolve(err({ code: 'Failure_UnknownCode', message: 'timeout' })),
                ),
            ),
        ).rejects.toEqual(new StakingAdapterError('Failure_UnknownCode'));
    });

    it('pushes a signed step without the EVM nonce, with no placeholder', async () => {
        const deps = createDeps();

        const result = await broadcast(deps, {
            signedStep: mockSignedStakingStep({ details: null }),
        });

        expect(result).toEqual({ txid: TXID, pendingTransaction: null });
        expect(deps.blockchain.pushTransaction).toHaveBeenCalled();
    });
});
