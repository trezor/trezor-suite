import {
    STAKING_PRODUCT_ERROR_CODES,
    STAKING_SIGNING_ERROR_CODES,
    StakingAdapterError,
    type StakingTransaction,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    MOCK_STAKING_CALL_ID,
    mockComposedStakingStep,
    mockStakingAccount,
    mockStakingErrorFeeLevel,
    mockStakingFeeLevels,
    mockStakingFinalFeeLevel,
    mockStakingRunOnDevice,
    mockStakingSigningDevice,
    mockStakingTransaction,
} from '@suite-common/earn-staking-common/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import { type ERRORS, type TrezorConnectCoreMethods } from '@trezor/connect-common';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { err, ok } from '@trezor/type-utils';

import { type SignEvmTransactionParams, signEvmTransaction } from './sign';
import { type EvmKitDeps, type EvmUnsignedTx } from './types';

const POOL = '0xD523794C879D9eC028960a231F866758e405bE34';
const DATA = '0x3a29dbae0000000000000000000000000000000000000000000000000000000000000001';
const SERIALIZED_TX = '0x02f8700180843b9aca00850430e23400';

const account = mockStakingAccount();
const device = mockStakingSigningDevice();
const unsignedTx: EvmUnsignedTx = {
    to: POOL,
    data: DATA,
    value: stakingAmountSchema.parse('1000000000000000000'),
    chainId: 1,
};
const composedStep = mockComposedStakingStep({ unsignedTx });

type GetAccountInfo = TrezorBlockchainApi['getAccountInfo'];
type EthereumSignTransaction = TrezorConnectCoreMethods['ethereumSignTransaction'];

const accountInfo = (confirmedNonce?: string): Awaited<ReturnType<GetAccountInfo>> =>
    ok({
        descriptor: account.descriptor,
        balance: account.balance,
        availableBalance: account.availableBalance,
        empty: false,
        history: { total: 1, unconfirmed: 0 },
        misc: { nonce: '9', ...(confirmedNonce === undefined ? {} : { confirmedNonce }) },
    });

const accountInfoFailure = (): Awaited<ReturnType<GetAccountInfo>> =>
    err({ code: 'Failure_UnknownCode', message: 'timeout' });

const signedResponse: EthereumSignTransaction = () =>
    Promise.resolve(ok({ v: '0x0', r: '0x1', s: '0x2', serializedTx: SERIALIZED_TX }));

const signingFailure =
    (message: string, code: ERRORS.ErrorCode = 'Failure_UnknownCode'): EthereumSignTransaction =>
    () =>
        Promise.resolve(err({ message, code }));

type CreateDepsParams = {
    getAccountInfo?: GetAccountInfo;
    ethereumSignTransaction?: EthereumSignTransaction;
};

const createDeps = ({
    getAccountInfo = () => Promise.resolve(accountInfo('7')),
    ethereumSignTransaction = signedResponse,
}: CreateDepsParams = {}) => {
    const blockchain = {
        estimateFee: mockNotExpected<TrezorBlockchainApi['estimateFee']>('estimateFee'),
        getAccountInfo: mock<GetAccountInfo>(getAccountInfo),
        pushTransaction: mockNotExpected<TrezorBlockchainApi['pushTransaction']>('pushTransaction'),
    };
    const connect = {
        ethereumSignTransaction: mock<EthereumSignTransaction>(ethereumSignTransaction),
    };

    return {
        ...createMockDeps<EvmKitDeps>({
            getTrezorBlockchain: () => blockchain,
            getTrezorConnect: () => connect,
        }),
        blockchain,
        connect,
    };
};

// A transaction the account signed, and one a stranger sent to it: both carry a nonce.
const ownPending = (nonce: number): StakingTransaction =>
    mockStakingTransaction({
        blockHeight: -1,
        ethereumSpecific: { status: -1, nonce, gasLimit: 21_000 },
        details: {
            vin: [{ n: 0, isAddress: true, isAccountOwned: true }],
            vout: [],
            size: 0,
            totalInput: '0',
            totalOutput: '0',
        },
    });
const foreignPending = (nonce: number): StakingTransaction =>
    mockStakingTransaction({
        type: 'recv',
        blockHeight: -1,
        ethereumSpecific: { status: -1, nonce, gasLimit: 21_000 },
        details: {
            vin: [
                {
                    n: 0,
                    isAddress: true,
                    addresses: ['0x0000000000000000000000000000000000000001'],
                },
            ],
            vout: [],
            size: 0,
            totalInput: '0',
            totalOutput: '0',
        },
    });

const sign = (
    deps = createDeps(),
    overrides: Partial<Parameters<typeof signEvmTransaction>[0]> = {},
) =>
    signEvmTransaction(
        {
            account,
            composedStep,
            feeLevel: 'normal',
            reportDetails: () => {},
            getTransactions: () => [],
            runOnDevice: mockStakingRunOnDevice({ device }),
            ...overrides,
        },
        deps,
    );

describe('signEvmTransaction', () => {
    it('resolves the nonce from the confirmed nonce and the own pending transactions, then signs', async () => {
        const deps = createDeps();

        const signed = await sign(deps, {
            getTransactions: () => [ownPending(7), foreignPending(8)],
        });

        expect(deps.blockchain.getAccountInfo).toHaveBeenCalledWith({
            coin: 'eth',
            descriptor: account.descriptor,
            identity: account.deviceState,
            details: 'basic',
            confirmedNonce: true,
        });
        expect(deps.connect.ethereumSignTransaction).toHaveBeenCalledWith({
            device,
            path: account.path,
            transaction: {
                to: POOL,
                value: '0xde0b6b3a7640000',
                chainId: 1,
                nonce: '0x8',
                gasLimit: '0x35b60',
                data: DATA,
                gasPrice: '0x7d2b7500',
                maxFeePerGas: undefined,
                maxPriorityFeePerGas: undefined,
            },
            chunkify: true,
            callId: MOCK_STAKING_CALL_ID,
        });
        expect(signed).toEqual({
            serializedTx: SERIALIZED_TX,
            details: { kind: 'ethereum', nonce: '8' },
        });
    });

    it('reports the nonce before the device prompt, so the review shows it while it signs', async () => {
        const deps = createDeps();
        const reportDetails = mock<SignEvmTransactionParams['reportDetails']>(() => {});

        await sign(deps, { getTransactions: () => [ownPending(7)], reportDetails });

        expect(reportDetails).toHaveBeenCalledWith({ kind: 'ethereum', nonce: '8' });
        expect(jest.mocked(reportDetails).mock.invocationCallOrder[0]).toBeLessThan(
            jest.mocked(deps.connect.ethereumSignTransaction).mock.invocationCallOrder[0] ?? 0,
        );
    });

    it('counts an own transaction sent while it fetched the confirmed nonce', async () => {
        const transactions: StakingTransaction[] = [];
        const deps = createDeps({
            getAccountInfo: () => {
                transactions.push(ownPending(7));

                return Promise.resolve(accountInfo('7'));
            },
        });

        const signed = await sign(deps, { getTransactions: () => transactions });

        expect(signed.details).toEqual({ kind: 'ethereum', nonce: '8' });
        expect(deps.connect.ethereumSignTransaction).toHaveBeenCalledWith(
            expect.objectContaining({ transaction: expect.objectContaining({ nonce: '0x8' }) }),
        );
    });

    it('walks the nonce once the device slot opens, past an own transaction synced during the wait', async () => {
        // Mobile waits for the device mutex: a send from another wallet on the same seed syncs in
        // as pending with the nonce the walk would have picked before the slot opened.
        const transactions: StakingTransaction[] = [];
        const reportDetails = mock<SignEvmTransactionParams['reportDetails']>(() => {});
        const runOnDevice: SignEvmTransactionParams['runOnDevice'] = call => {
            transactions.push(ownPending(7));

            return mockStakingRunOnDevice({ device })(call);
        };
        const deps = createDeps();

        const signed = await sign(deps, {
            getTransactions: () => transactions,
            runOnDevice,
            reportDetails,
        });

        expect(signed.details).toEqual({ kind: 'ethereum', nonce: '8' });
        expect(reportDetails).toHaveBeenCalledWith({ kind: 'ethereum', nonce: '8' });
        expect(deps.connect.ethereumSignTransaction).toHaveBeenCalledWith(
            expect.objectContaining({ transaction: expect.objectContaining({ nonce: '0x8' }) }),
        );
        // The backend is asked once, before the slot, which holds the device for the prompt alone.
        expect(deps.blockchain.getAccountInfo).toHaveBeenCalledTimes(1);
    });

    it('resolves the nonce before the device and reports nothing when the device refuses', async () => {
        const reportDetails = mock<SignEvmTransactionParams['reportDetails']>(() => {});
        const deps = createDeps();
        // The engine refuses the device call of a signing the user cancelled meanwhile.
        const runOnDevice: SignEvmTransactionParams['runOnDevice'] = () =>
            Promise.reject(new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.cancelled));

        await expect(sign(deps, { runOnDevice, reportDetails })).rejects.toEqual(
            new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.cancelled),
        );
        expect(deps.blockchain.getAccountInfo).toHaveBeenCalled();
        expect(deps.connect.ethereumSignTransaction).not.toHaveBeenCalled();
        expect(reportDetails).not.toHaveBeenCalled();
    });

    it('runs the product check once the device slot opens and signs nothing it refuses', async () => {
        const order: string[] = [];
        const deps = createDeps({
            getAccountInfo: () => {
                order.push('nonce');

                return Promise.resolve(accountInfo('7'));
            },
        });
        const runOnDevice: SignEvmTransactionParams['runOnDevice'] = call => {
            order.push('slot');

            return mockStakingRunOnDevice({ device })(call);
        };
        const refusal = new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.operationUnavailable);
        const reportDetails = mock<SignEvmTransactionParams['reportDetails']>(() => {});

        await expect(
            sign(deps, {
                runOnDevice,
                reportDetails,
                verifyBeforeDevice: () => {
                    order.push('verify');
                    throw refusal;
                },
            }),
        ).rejects.toBe(refusal);
        expect(order).toEqual(['nonce', 'slot', 'verify']);
        expect(reportDetails).not.toHaveBeenCalled();
        expect(deps.connect.ethereumSignTransaction).not.toHaveBeenCalled();
    });

    it('runs the product check against the backend beside the nonce request', async () => {
        const order: string[] = [];
        const deps = createDeps({
            getAccountInfo: () => {
                order.push('nonce asked');

                return new Promise(resolve => {
                    setTimeout(() => {
                        order.push('nonce answered');
                        resolve(accountInfo('7'));
                    }, 0);
                });
            },
        });

        await sign(deps, {
            verifyWhileResolvingNonce: () => {
                order.push('verify asked');

                return Promise.resolve();
            },
        });

        expect(order).toEqual(['verify asked', 'nonce asked', 'nonce answered']);
        expect(deps.connect.ethereumSignTransaction).toHaveBeenCalledTimes(1);
    });

    it('signs nothing the product check against the backend refuses', async () => {
        const deps = createDeps();
        const refusal = new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked);
        const reportDetails = mock<SignEvmTransactionParams['reportDetails']>(() => {});

        await expect(
            sign(deps, {
                reportDetails,
                verifyWhileResolvingNonce: () => Promise.reject(refusal),
            }),
        ).rejects.toBe(refusal);
        expect(reportDetails).not.toHaveBeenCalled();
        expect(deps.connect.ethereumSignTransaction).not.toHaveBeenCalled();
    });

    // The evm-rpc worker reports the mined count beside the pending-inclusive one.
    it('signs on the mined count of a direct RPC backend, not on its pending-inclusive nonce', async () => {
        const deps = createDeps({
            getAccountInfo: () =>
                Promise.resolve(
                    ok({
                        descriptor: account.descriptor,
                        balance: account.balance,
                        availableBalance: account.availableBalance,
                        empty: false,
                        history: { total: 1, unconfirmed: 1 },
                        misc: { nonce: '8', confirmedNonce: '7' },
                    }),
                ),
        });

        await expect(sign(deps)).resolves.toMatchObject({
            details: { kind: 'ethereum', nonce: '7' },
        });
    });

    it('reports nothing when it cannot resolve the nonce', async () => {
        const reportDetails = mock<SignEvmTransactionParams['reportDetails']>(() => {});

        await expect(
            sign(createDeps({ getAccountInfo: () => Promise.resolve(accountInfo()) }), {
                reportDetails,
            }),
        ).rejects.toEqual(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.nonceUnavailable));
        expect(reportDetails).not.toHaveBeenCalled();
    });

    it('signs an EIP-1559 level by its fee pair at its own gas limit', async () => {
        const deps = createDeps();

        await sign(deps, {
            composedStep: mockComposedStakingStep({
                unsignedTx,
                feeLevels: mockStakingFeeLevels({
                    custom: mockStakingFinalFeeLevel({
                        feePerUnit: '5',
                        feeLimit: '600000',
                        extras: {
                            estimatedFeeLimit: '520000',
                            maxFeePerGas: '5',
                            maxPriorityFeePerGas: '2',
                        },
                    }),
                }),
            }),
            feeLevel: 'custom',
            runOnDevice: mockStakingRunOnDevice({ device, chunkify: false }),
        });

        expect(deps.connect.ethereumSignTransaction).toHaveBeenCalledWith(
            expect.objectContaining({
                transaction: expect.objectContaining({
                    gasLimit: '0x927c0',
                    gasPrice: undefined,
                    maxFeePerGas: '0x12a05f200',
                    maxPriorityFeePerGas: '0x77359400',
                }),
                chunkify: false,
            }),
        );
    });

    it('refuses to sign without a confirmed nonce from the backend', async () => {
        const failed = createDeps({ getAccountInfo: () => Promise.resolve(accountInfoFailure()) });
        const unconfirmed = createDeps({ getAccountInfo: () => Promise.resolve(accountInfo()) });

        await expect(sign(failed)).rejects.toEqual(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.nonceUnavailable),
        );
        await expect(sign(unconfirmed)).rejects.toEqual(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.nonceUnavailable),
        );
        expect(failed.connect.ethereumSignTransaction).not.toHaveBeenCalled();
    });

    it("refuses a transaction for another chain than the account's, before the backend", async () => {
        const deps = createDeps();

        await expect(
            sign(deps, {
                composedStep: mockComposedStakingStep({
                    unsignedTx: { ...unsignedTx, chainId: 560_048 },
                }),
            }),
        ).rejects.toEqual(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.chainMismatch));
        expect(deps.blockchain.getAccountInfo).not.toHaveBeenCalled();
    });

    it('refuses a level that was not priced', async () => {
        const deps = createDeps();

        await expect(
            sign(deps, {
                composedStep: mockComposedStakingStep({
                    unsignedTx,
                    feeLevels: mockStakingFeeLevels({ normal: mockStakingErrorFeeLevel() }),
                }),
            }),
        ).rejects.toEqual(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.feeLevelUnavailable));
        await expect(sign(deps, { feeLevel: 'custom' })).rejects.toEqual(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.feeLevelUnavailable),
        );
        expect(deps.blockchain.getAccountInfo).not.toHaveBeenCalled();
    });

    it('maps a refusal on the device to the signing error codes', async () => {
        const cancelled = createDeps({
            ethereumSignTransaction: signingFailure('Cancelled', 'Failure_ActionCancelled'),
        });
        const expired = createDeps({ ethereumSignTransaction: signingFailure('tx-timeout') });

        await expect(sign(cancelled)).rejects.toEqual(
            new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.cancelled),
        );
        await expect(sign(expired)).rejects.toEqual(
            new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.expired),
        );
    });
});
