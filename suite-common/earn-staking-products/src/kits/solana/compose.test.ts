import {
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    type StakingStepOutput,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import { mockStakingAccount } from '@suite-common/earn-staking-common/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { SOLANA_TX_VALIDITY_MS } from '@trezor/network-solana/constants';
import type {
    PrepareStakeSolTxErrorCode,
    PrepareStakeSolTxResponse,
    SolanaTxMeta,
    TransactionShim,
} from '@trezor/network-solana/types';
import { err, ok } from '@trezor/type-utils';

import { composeSolanaTransaction } from './compose';
import {
    type SolanaKitBackendDeps,
    type SolanaStakingBuild,
    type SolanaStakingBuildParams,
} from './types';
import { ZERO_STAKING_AMOUNT } from '../../utils/stakingAmounts';

type EstimateFee = TrezorBlockchainApi['estimateFee'];

const DESCRIPTOR = '4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi';
const STAKE_AMOUNT = stakingAmountSchema.parse('1000000000');
const ESTIMATED_FEE = { feePerUnit: '150000', feeLimit: '250000', feePerTx: '42500' };

const mockConnection = { kind: 'connection' };

// The runtime is reduced to the one factory the kit calls; the builders are the product's.
const mockRuntime = {
    selectSolanaConnection: () => mockConnection,
    address: (value: string) => value,
};

jest.mock('@trezor/network-solana/runtime', () => ({
    __esModule: true,
    default: () => Promise.resolve(mockRuntime),
}));

const account = mockStakingAccount({
    symbol: asNetworkSymbol('sol'),
    descriptor: DESCRIPTOR,
    balance: '2500000000',
    availableBalance: '2500000000',
    misc: {},
});

const outputs: StakingStepOutput[] = [{ address: DESCRIPTOR, amount: STAKE_AMOUNT }];

const mockTxShim = (serialized: string): TransactionShim => ({
    serialize: () => serialized,
    serializeMessage: () => `${serialized}-message`,
    addSignature: mockNotExpected<TransactionShim['addSignature']>('addSignature'),
});

const mockTxMeta = (overrides: Partial<SolanaTxMeta> = {}): SolanaTxMeta => ({
    deviceAmountLamports: '1002282880',
    feeLamports: '42500',
    rentLamports: '2282880',
    feeIncludingRentLamports: '2325380',
    hasSplitInstruction: false,
    lastValidBlockHeight: 1_000_000,
    sourceStakeAccounts: [],
    ...overrides,
});

// A build that answers the draft on the default budget and the composed one on the estimate.
const mockBuild = (meta: SolanaTxMeta = mockTxMeta()) =>
    mock<SolanaStakingBuild>(({ estimatedFee }: SolanaStakingBuildParams) =>
        Promise.resolve({
            success: true,
            txShim: mockTxShim(estimatedFee === undefined ? 'draft' : 'composed'),
            solanaTxMeta: meta,
        }),
    );

const buildFailure = (errorCode: PrepareStakeSolTxErrorCode): PrepareStakeSolTxResponse => ({
    success: false,
    errorCode,
    errorMessage: 'refused',
});

const createDeps = (
    estimateFee: EstimateFee = () =>
        Promise.resolve(
            ok({
                blockTime: -1,
                minFee: 5000,
                maxFee: 1,
                minPriorityFee: 0,
                levels: [ESTIMATED_FEE],
            }),
        ),
) => {
    const blockchain = {
        getInfo: mockNotExpected<TrezorBlockchainApi['getInfo']>('getInfo'),
        estimateFee: mock<EstimateFee>(estimateFee),
        pushTransaction: mockNotExpected<TrezorBlockchainApi['pushTransaction']>('pushTransaction'),
    };

    return {
        ...createMockDeps<SolanaKitBackendDeps>({
            getTrezorBlockchain: () => blockchain,
            getBlockchainUrl: () => 'https://sol1.trezor.io/',
        }),
        blockchain,
    };
};

const compose = (
    overrides: Partial<Parameters<typeof composeSolanaTransaction>[0]> = {},
    deps = createDeps(),
) =>
    composeSolanaTransaction(
        { account, build: mockBuild(), outputs, spentFromBalance: STAKE_AMOUNT, ...overrides },
        deps,
    );

describe('composeSolanaTransaction', () => {
    it('estimates the fee on the draft and composes on the estimated budget', async () => {
        const build = mockBuild();
        const deps = createDeps();

        const composed = await compose({ build }, deps);

        expect(build).toHaveBeenNthCalledWith(1, {
            runtime: mockRuntime,
            connection: mockConnection,
        });
        expect(deps.blockchain.estimateFee).toHaveBeenCalledWith({
            coin: 'sol',
            request: { specific: { data: 'draft', newAccountProgramName: 'staking' } },
        });
        expect(build).toHaveBeenNthCalledWith(2, {
            runtime: mockRuntime,
            connection: mockConnection,
            estimatedFee: ESTIMATED_FEE,
        });
        expect(composed).toEqual({
            feeLevels: {
                normal: {
                    type: 'final',
                    fee: '2325380',
                    totalSpent: '1002325380',
                    feePerUnit: '150000',
                    feeLimit: '250000',
                    max: null,
                    extras: {},
                },
            },
            outputs,
            unsignedTx: { fee: ESTIMATED_FEE, meta: mockTxMeta() },
            validityMs: SOLANA_TX_VALIDITY_MS,
        });
    });

    it('gives the signature four fifths of the blockhash validity', () => {
        expect(SOLANA_TX_VALIDITY_MS).toBe(24_000);
    });

    it('prices the draft without the rent flag when no stake account is created', async () => {
        const deps = createDeps();

        await compose({ build: mockBuild(mockTxMeta({ rentLamports: '0' })) }, deps);

        expect(deps.blockchain.estimateFee).toHaveBeenCalledWith({
            coin: 'sol',
            request: { specific: { data: 'draft' } },
        });
    });

    it('refuses a spend the balance does not cover with the fee', async () => {
        const composed = await compose({
            spentFromBalance: stakingAmountSchema.parse('2499000000'),
        });

        expect(composed.feeLevels.normal).toEqual({
            type: 'error',
            error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
            errorMessage: {
                id: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
                values: { networkDisplaySymbol: 'SOL' },
            },
        });
    });

    it('spends the fee alone when the operation takes nothing from the balance', async () => {
        const composed = await compose({
            build: mockBuild(mockTxMeta({ deviceAmountLamports: '5000000000' })),
            spentFromBalance: ZERO_STAKING_AMOUNT,
        });

        expect(composed.feeLevels.normal).toMatchObject({ type: 'final', totalSpent: '2325380' });
    });

    it.each([
        {
            errorCode: 'INSUFFICIENT_ACTIVE_STAKE',
            messageId: 'TR_STAKE_SOL_STAKED_BALANCE_CHANGED',
            stale: { isAccountStale: true },
        },
        {
            errorCode: 'NO_CLAIMABLE_STAKE',
            messageId: 'TR_STAKE_SOL_NOTHING_TO_CLAIM',
            stale: { isAccountStale: true },
        },
        { errorCode: 'INVALID_FEE', messageId: 'TR_STAKE_SOL_FEE_ESTIMATE_INVALID', stale: {} },
    ] as const)(
        'answers a build the chain state refuses with $errorCode as an error level',
        async ({ errorCode, messageId, stale }) => {
            const deps = createDeps();

            const composed = await compose(
                { build: mock<SolanaStakingBuild>(() => Promise.resolve(buildFailure(errorCode))) },
                deps,
            );

            expect(composed).toEqual({
                feeLevels: {
                    normal: {
                        type: 'error',
                        error: errorCode,
                        errorMessage: { id: messageId },
                        ...stale,
                    },
                },
                outputs,
                unsignedTx: null,
                validityMs: null,
            });
            expect(deps.blockchain.estimateFee).not.toHaveBeenCalled();
        },
    );

    it('refuses a build that fails for another reason', async () => {
        await expect(
            compose({
                build: mock<SolanaStakingBuild>(() => Promise.resolve(buildFailure('UNKNOWN'))),
            }),
        ).rejects.toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.buildFailed));
    });

    it('refuses a split the stake accounts no longer admit as a stale account', async () => {
        await expect(
            compose({
                build: mock<SolanaStakingBuild>(() =>
                    Promise.resolve(buildFailure('INVALID_SPLIT')),
                ),
            }),
        ).rejects.toMatchObject({
            code: STAKING_PRODUCT_ERROR_CODES.unstakeSplitInvalid,
            isAccountStale: true,
        });
    });

    it('answers a rebuild the estimated budget invalidates as an error level', async () => {
        const build = mock<SolanaStakingBuild>(({ estimatedFee }: SolanaStakingBuildParams) =>
            Promise.resolve(
                estimatedFee === undefined
                    ? { success: true, txShim: mockTxShim('draft'), solanaTxMeta: mockTxMeta() }
                    : buildFailure('INVALID_FEE'),
            ),
        );

        const composed = await compose({ build });

        expect(composed.feeLevels.normal).toMatchObject({ type: 'error', error: 'INVALID_FEE' });
    });

    it('refuses when the backend estimates no fee', async () => {
        await expect(
            compose(
                {},
                createDeps(() =>
                    Promise.resolve(err({ code: 'Failure_UnknownCode', message: 'timeout' })),
                ),
            ),
        ).rejects.toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.feeEstimateFailed));
    });

    it.each([
        {
            name: 'a split unstake that moves the rent',
            spent: '0',
            meta: { rentLamports: '2282880' },
        },
        { name: 'a stake of the whole balance', spent: '2499000000', meta: { rentLamports: '0' } },
    ])(
        'answers an estimate that fails on $name the balance cannot pay as not enough for the fee',
        async ({ spent, meta }) => {
            const deps = createDeps(() =>
                Promise.resolve(err({ code: 'Failure_UnknownCode', message: 'simulation failed' })),
            );

            const composed = await compose(
                {
                    account: { ...account, availableBalance: '1000000' },
                    build: mockBuild(mockTxMeta(meta)),
                    spentFromBalance: stakingAmountSchema.parse(spent),
                },
                deps,
            );

            expect(composed).toEqual({
                feeLevels: {
                    normal: {
                        type: 'error',
                        error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
                        errorMessage: {
                            id: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
                            values: { networkDisplaySymbol: 'SOL' },
                        },
                    },
                },
                outputs,
                unsignedTx: null,
                validityMs: null,
            });
        },
    );

    it('prices the transaction again when the chain changed the selection between the builds', async () => {
        const splitMeta = mockTxMeta({ hasSplitInstruction: true });
        const metas = [mockTxMeta(), splitMeta, splitMeta, splitMeta];
        const build = mock<SolanaStakingBuild>(({ estimatedFee }: SolanaStakingBuildParams) =>
            Promise.resolve({
                success: true,
                txShim: mockTxShim(estimatedFee === undefined ? 'draft' : 'composed'),
                solanaTxMeta: metas.shift() ?? splitMeta,
            }),
        );
        const deps = createDeps();

        const composed = await compose({ build }, deps);

        expect(build).toHaveBeenCalledTimes(4);
        expect(deps.blockchain.estimateFee).toHaveBeenCalledTimes(2);
        expect(composed.unsignedTx).toEqual({ fee: ESTIMATED_FEE, meta: splitMeta });
    });

    it('prices the transaction again when the priced build draws on other stake accounts to the same total', async () => {
        // One 5 SOL account at the draft; at the priced build the epoch moved and the runtime takes
        // a 2 and a 3 SOL account instead: the amount, the rent and the split flag all agree.
        const draftMeta = mockTxMeta({
            deviceAmountLamports: '5000000000',
            rentLamports: '0',
            feeIncludingRentLamports: '42500',
            sourceStakeAccounts: [{ address: 'stake-account-1', lamports: '5000000000' }],
        });
        const movedMeta = mockTxMeta({
            ...draftMeta,
            sourceStakeAccounts: [
                { address: 'stake-account-2', lamports: '2000000000' },
                { address: 'stake-account-3', lamports: '3000000000' },
            ],
        });
        const metas = [draftMeta, movedMeta, movedMeta, movedMeta];
        const build = mock<SolanaStakingBuild>(({ estimatedFee }: SolanaStakingBuildParams) =>
            Promise.resolve({
                success: true,
                txShim: mockTxShim(estimatedFee === undefined ? 'draft' : 'composed'),
                solanaTxMeta: metas.shift() ?? movedMeta,
            }),
        );
        const deps = createDeps();

        const composed = await compose({ build, spentFromBalance: ZERO_STAKING_AMOUNT }, deps);

        expect(build).toHaveBeenCalledTimes(4);
        expect(deps.blockchain.estimateFee).toHaveBeenCalledTimes(2);
        expect(composed.unsignedTx).toEqual({ fee: ESTIMATED_FEE, meta: movedMeta });
    });

    it('keeps the estimate when the priced build lists the same stake accounts in another order', async () => {
        const accounts = [
            { address: 'stake-account-2', lamports: '2000000000' },
            { address: 'stake-account-3', lamports: '3000000000' },
        ];
        const metas = [
            mockTxMeta({ sourceStakeAccounts: accounts }),
            mockTxMeta({ sourceStakeAccounts: accounts.toReversed() }),
        ];
        const build = mock<SolanaStakingBuild>(() =>
            Promise.resolve({
                success: true,
                txShim: mockTxShim('built'),
                solanaTxMeta: metas.shift() ?? mockTxMeta(),
            }),
        );
        const deps = createDeps();

        await compose({ build }, deps);

        expect(build).toHaveBeenCalledTimes(2);
        expect(deps.blockchain.estimateFee).toHaveBeenCalledTimes(1);
    });

    it('refuses when the selection keeps changing between the builds', async () => {
        let isSplit = false;
        const build = mock<SolanaStakingBuild>(() => {
            isSplit = !isSplit;

            return Promise.resolve({
                success: true,
                txShim: mockTxShim('built'),
                solanaTxMeta: mockTxMeta({ hasSplitInstruction: isSplit }),
            });
        });

        await expect(compose({ build })).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.buildFailed),
        );
        expect(build).toHaveBeenCalledTimes(4);
    });

    it.each([
        { field: 'a rate in exponent notation', fee: { ...ESTIMATED_FEE, feePerUnit: '1e5' } },
        { field: 'a fractional limit', fee: { ...ESTIMATED_FEE, feeLimit: '250000.5' } },
    ])('refuses an estimate with $field, which no fee level holds', async ({ fee }) => {
        const deps = createDeps(() =>
            Promise.resolve(
                ok({ blockTime: -1, minFee: 5000, maxFee: 1, minPriorityFee: 0, levels: [fee] }),
            ),
        );

        await expect(compose({}, deps)).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.feeEstimateFailed),
        );
    });
});
