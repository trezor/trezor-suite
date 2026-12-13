import {
    STAKING_SIGNING_ERROR_CODES,
    StakingAdapterError,
    type StakingTransaction,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockStakingAccount,
    mockStakingErrorFeeLevel,
    mockStakingFeeLevels,
    mockStakingFinalFeeLevel,
    mockStakingSigningDevice,
    mockStakingTransaction,
} from '@suite-common/earn-staking-common/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import { type ERRORS, type TrezorConnectCoreMethods } from '@trezor/connect-common';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { err, ok } from '@trezor/type-utils';

import { type SignEvmTransactionParams, signEvmTransaction } from './sign';
import { EVM_KIT_ERROR_CODES, type EvmKitDeps, type EvmUnsignedTx } from './types';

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
            device,
            chunkify: true,
            reportDetails: () => {},
            getTransactions: () => [],
            isCancelled: () => false,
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

    it('stops before the device when the user cancelled while it fetched the nonce', async () => {
        let isCancelled = false;
        const reportDetails = mock<SignEvmTransactionParams['reportDetails']>(() => {});
        const deps = createDeps({
            getAccountInfo: () => {
                isCancelled = true;

                return Promise.resolve(accountInfo('7'));
            },
        });

        await expect(sign(deps, { isCancelled: () => isCancelled, reportDetails })).rejects.toEqual(
            new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.cancelled),
        );
        expect(deps.connect.ethereumSignTransaction).not.toHaveBeenCalled();
        expect(reportDetails).not.toHaveBeenCalled();
    });

    it('reports nothing when it cannot resolve the nonce', async () => {
        const reportDetails = mock<SignEvmTransactionParams['reportDetails']>(() => {});

        await expect(
            sign(createDeps({ getAccountInfo: () => Promise.resolve(accountInfo()) }), {
                reportDetails,
            }),
        ).rejects.toEqual(new StakingAdapterError(EVM_KIT_ERROR_CODES.nonceUnavailable));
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
            chunkify: false,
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
            new StakingAdapterError(EVM_KIT_ERROR_CODES.nonceUnavailable),
        );
        await expect(sign(unconfirmed)).rejects.toEqual(
            new StakingAdapterError(EVM_KIT_ERROR_CODES.nonceUnavailable),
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
        ).rejects.toEqual(new StakingAdapterError(EVM_KIT_ERROR_CODES.chainMismatch));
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
        ).rejects.toEqual(new StakingAdapterError(EVM_KIT_ERROR_CODES.feeLevelUnavailable));
        await expect(sign(deps, { feeLevel: 'custom' })).rejects.toEqual(
            new StakingAdapterError(EVM_KIT_ERROR_CODES.feeLevelUnavailable),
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
