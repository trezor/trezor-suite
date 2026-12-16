import {
    STAKING_PRODUCT_ERROR_CODES,
    STAKING_SIGNING_ERROR_CODES,
    StakingAdapterError,
    type StakingSigningDevice,
} from '@suite-common/earn-staking-common';
import {
    MOCK_STAKING_CALL_ID,
    mockComposedStakingStep,
    mockStakingAccount,
    mockStakingRunOnDevice,
    mockStakingSigningDevice,
} from '@suite-common/earn-staking-common/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import type { TrezorConnectCoreMethods } from '@trezor/connect-common';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import type {
    PrepareStakeSolTxErrorCode,
    PrepareStakeSolTxResponse,
    SolanaTxMeta,
    TransactionShim,
} from '@trezor/network-solana/types';
import { err, ok } from '@trezor/type-utils';

import { signSolanaTransaction } from './sign';
import {
    type SolanaKitDeps,
    type SolanaRuntime,
    type SolanaStakingBuild,
    solanaUnsignedTxSchema,
} from './types';

type SolanaSignTransaction = TrezorConnectCoreMethods['solanaSignTransaction'];

const DESCRIPTOR = '4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi';
const SIGNATURE = '11'.repeat(64);

const mockConnection = { kind: 'connection' };

const mockSimulateSerializedTransaction = mock<SolanaRuntime['simulateSerializedTransaction']>(() =>
    Promise.resolve(null),
);

// The runtime is reduced to what the kit calls; the builders are the product's.
const mockRuntime = {
    selectSolanaConnection: () => mockConnection,
    address: (value: string) => `address(${value})`,
    simulateSerializedTransaction: mockSimulateSerializedTransaction,
    getTransactionSignature: (rawTx: string) => `signature(${rawTx})`,
};

jest.mock('@trezor/network-solana/runtime', () => ({
    __esModule: true,
    default: () => Promise.resolve(mockRuntime),
}));

const account = mockStakingAccount({
    symbol: asNetworkSymbol('sol'),
    descriptor: DESCRIPTOR,
    path: "m/44'/501'/0'/0'",
    misc: {},
});

const device: StakingSigningDevice = mockStakingSigningDevice();

const meta: SolanaTxMeta = {
    deviceAmountLamports: '1002282880',
    feeLamports: '42500',
    rentLamports: '2282880',
    feeIncludingRentLamports: '2325380',
    hasSplitInstruction: false,
    lastValidBlockHeight: 1_000_000,
    sourceStakeAccounts: [{ address: 'stake-account-1', lamports: '1000000000' }],
};

const unsignedTx = solanaUnsignedTxSchema.parse({
    fee: { feePerUnit: '150000', feeLimit: '250000', feePerTx: '42500' },
    meta,
});

const composedStep = mockComposedStakingStep({ unsignedTx, validityMs: 24_000 });

const createTxShim = () => {
    const txShim: TransactionShim = {
        serialize: () => 'signed-transaction',
        serializeMessage: () => 'message',
        addSignature: mock<TransactionShim['addSignature']>(() => undefined),
    };

    return txShim;
};

const createDeps = (
    solanaSignTransaction: SolanaSignTransaction = () =>
        Promise.resolve(ok({ signature: SIGNATURE })),
) => {
    const connect = {
        solanaSignTransaction: mock<SolanaSignTransaction>(solanaSignTransaction),
    };
    const blockchain = {
        getInfo: mockNotExpected<TrezorBlockchainApi['getInfo']>('getInfo'),
        estimateFee: mockNotExpected<TrezorBlockchainApi['estimateFee']>('estimateFee'),
        pushTransaction: mockNotExpected<TrezorBlockchainApi['pushTransaction']>('pushTransaction'),
    };

    return {
        ...createMockDeps<SolanaKitDeps>({
            getTrezorConnect: () => connect,
            getTrezorBlockchain: () => blockchain,
            getBlockchainUrl: () => 'https://sol1.trezor.io/',
        }),
        connect,
    };
};

const buildFailure = (errorCode: PrepareStakeSolTxErrorCode): PrepareStakeSolTxResponse => ({
    success: false,
    errorCode,
    errorMessage: 'refused',
});

const sign = (
    build: SolanaStakingBuild = () =>
        Promise.resolve({ success: true, txShim: createTxShim(), solanaTxMeta: meta }),
    deps = createDeps(),
    runOnDevice = mockStakingRunOnDevice({ device }),
) => signSolanaTransaction({ account, build, composedStep, runOnDevice }, deps);

describe('signSolanaTransaction', () => {
    it('rebuilds on the composed budget, signs the message and attaches the signature', async () => {
        const txShim = createTxShim();
        // A fresh blockhash: the rebuild expires later than the composed transaction.
        const build = mock<SolanaStakingBuild>(() =>
            Promise.resolve({
                success: true,
                txShim,
                solanaTxMeta: { ...meta, lastValidBlockHeight: 1_000_400 },
            }),
        );
        const deps = createDeps();

        await expect(sign(build, deps)).resolves.toEqual({
            serializedTx: 'signed-transaction',
            details: null,
            signedPayload: {
                lastValidBlockHeight: 1_000_400,
                signature: 'signature(signed-transaction)',
            },
        });

        expect(build).toHaveBeenCalledWith({
            runtime: mockRuntime,
            connection: mockConnection,
            estimatedFee: unsignedTx.fee,
        });
        expect(mockSimulateSerializedTransaction).toHaveBeenCalledWith(
            mockConnection,
            'signed-transaction',
        );
        expect(deps.connect.solanaSignTransaction).toHaveBeenCalledWith({
            device,
            path: account.path,
            serializedTx: 'message',
            chunkify: true,
            callId: MOCK_STAKING_CALL_ID,
        });
        expect(txShim.addSignature).toHaveBeenCalledWith(`address(${DESCRIPTOR})`, SIGNATURE);
    });

    it('rebuilds before the device and signs nothing when the device refuses', async () => {
        const deps = createDeps();
        const build = mock<SolanaStakingBuild>(() =>
            Promise.resolve({ success: true, txShim: createTxShim(), solanaTxMeta: meta }),
        );
        // The engine refuses the device call of a signing the user cancelled meanwhile.
        const runOnDevice = () =>
            Promise.reject(new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.cancelled));

        await expect(sign(build, deps, runOnDevice)).rejects.toThrow(
            new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.cancelled),
        );
        expect(build).toHaveBeenCalled();
        expect(deps.connect.solanaSignTransaction).not.toHaveBeenCalled();
    });

    it.each([
        {
            change: 'a withdrawal that takes another account',
            diff: { deviceAmountLamports: '2502282880' },
        },
        { change: 'an unstake that now splits an account', diff: { hasSplitInstruction: true } },
        {
            change: 'a split that now moves rent',
            diff: { rentLamports: '0', feeIncludingRentLamports: '42500' },
        },
        { change: 'a transaction with other instructions', diff: { feeLamports: '45000' } },
        {
            change: 'a withdrawal that takes another account of the same balance',
            diff: { sourceStakeAccounts: [{ address: 'stake-account-2', lamports: '1000000000' }] },
        },
    ])(
        'refuses before the device when the rebuild differs from the composed step: $change',
        async ({ diff }) => {
            const deps = createDeps();

            await expect(
                sign(
                    () =>
                        Promise.resolve({
                            success: true,
                            txShim: createTxShim(),
                            solanaTxMeta: { ...meta, ...diff },
                        }),
                    deps,
                ),
            ).rejects.toMatchObject({
                code: STAKING_PRODUCT_ERROR_CODES.composedStepStale,
                isAccountStale: true,
            });
            expect(deps.connect.solanaSignTransaction).not.toHaveBeenCalled();
        },
    );

    it('refuses before the device a rebuild the chain would refuse, as a stale account', async () => {
        const deps = createDeps();
        mockSimulateSerializedTransaction.mockResolvedValueOnce('InsufficientFundsForFee');

        await expect(
            sign(
                () =>
                    Promise.resolve({ success: true, txShim: createTxShim(), solanaTxMeta: meta }),
                deps,
            ),
        ).rejects.toMatchObject({
            code: STAKING_PRODUCT_ERROR_CODES.composedStepStale,
            isAccountStale: true,
        });
        expect(deps.connect.solanaSignTransaction).not.toHaveBeenCalled();
    });

    it('refuses a rebuild the chain state refuses with its code, as a stale account', async () => {
        await expect(
            sign(() => Promise.resolve(buildFailure('INSUFFICIENT_ACTIVE_STAKE'))),
        ).rejects.toMatchObject({ code: 'INSUFFICIENT_ACTIVE_STAKE', isAccountStale: true });
    });

    it('refuses a split the stake accounts no longer admit as a stale account', async () => {
        const deps = createDeps();

        await expect(
            sign(() => Promise.resolve(buildFailure('INVALID_SPLIT')), deps),
        ).rejects.toMatchObject({
            code: STAKING_PRODUCT_ERROR_CODES.unstakeSplitInvalid,
            isAccountStale: true,
        });
        expect(deps.connect.solanaSignTransaction).not.toHaveBeenCalled();
    });

    it('names a backend that fails during the simulation, without touching the device', async () => {
        const deps = createDeps();
        mockSimulateSerializedTransaction.mockRejectedValueOnce(new Error('fetch failed'));

        await expect(sign(undefined, deps)).rejects.toMatchObject({
            code: STAKING_PRODUCT_ERROR_CODES.backendUnavailable,
            isAccountStale: false,
        });
        expect(deps.connect.solanaSignTransaction).not.toHaveBeenCalled();
    });

    it('refuses a rebuild that fails for another reason', async () => {
        await expect(sign(() => Promise.resolve(buildFailure('UNKNOWN')))).rejects.toMatchObject({
            code: STAKING_PRODUCT_ERROR_CODES.buildFailed,
            isAccountStale: false,
        });
        await expect(sign(() => Promise.resolve(buildFailure('UNKNOWN')))).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.buildFailed),
        );
    });

    it.each([
        {
            failure: { code: 'Failure_ActionCancelled', message: 'Cancelled' },
            code: 'signing-cancelled',
        },
        { failure: { code: 'Method_Interrupted', message: 'tx-timeout' }, code: 'signing-expired' },
        { failure: { code: 'Failure_UnknownCode', message: 'boom' }, code: 'Failure_UnknownCode' },
    ] as const)('maps a device failure $failure.message to $code', async ({ failure, code }) => {
        const deps = createDeps(() => Promise.resolve(err(failure)));

        await expect(sign(undefined, deps)).rejects.toThrow(new StakingAdapterError(code));
    });

    it('names the cancelled and expired codes the engine reads', () => {
        expect(STAKING_SIGNING_ERROR_CODES).toMatchObject({
            cancelled: 'signing-cancelled',
            expired: 'signing-expired',
        });
    });
});
