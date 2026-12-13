import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import {
    mockStakingAccount,
    mockStakingFeeInfo,
    mockStakingPlan,
    mockStakingStep,
} from '@suite-common/earn-staking-common/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import type { SolanaTxMeta, TransactionShim } from '@trezor/network-solana/types';
import { ok } from '@trezor/type-utils';

import { composeSolanaEverstakeNativeStep } from './compose';
import { SOLANA_EVERSTAKE_NATIVE_PRODUCT_LIMITS } from './limits';
import type { SolanaKitBlockchainDep, SolanaRuntime } from '../../../kits/solana/types';
import type { SolanaStepPayload } from '../types';

const DESCRIPTOR = '4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi';
const VALIDATOR = '9QU2QSxhb24FUX3Tu2FpczXjpK3VYrvRudywSZaM29mF';
const ESTIMATED_FEE = { feePerUnit: '150000', feeLimit: '250000', feePerTx: '42500' };

const txShim: TransactionShim = {
    serialize: () => 'serialized',
    serializeMessage: () => 'message',
    addSignature: mockNotExpected<TransactionShim['addSignature']>('addSignature'),
};

const stakeMeta: SolanaTxMeta = {
    deviceAmountLamports: '1002282880',
    feeLamports: '42500',
    rentLamports: '2282880',
    feeIncludingRentLamports: '2325380',
    hasSplitInstruction: false,
    lastValidBlockHeight: 1_000_000,
};

// What the runtime withdraws: the whole claimable account, its rent included.
const withdrawMeta: SolanaTxMeta = {
    ...stakeMeta,
    deviceAmountLamports: '1502282880',
    rentLamports: '0',
    feeIncludingRentLamports: '42500',
};

// What the runtime unstakes: the requested 5 SOL of whole active accounts.
const unstakeMeta: SolanaTxMeta = {
    ...stakeMeta,
    deviceAmountLamports: '5000000000',
    rentLamports: '0',
    feeIncludingRentLamports: '42500',
};

const prepared = (solanaTxMeta: SolanaTxMeta) =>
    Promise.resolve({ success: true as const, txShim, solanaTxMeta });

// The runtime is reduced to what the product and the kit call.
const mockRuntime = {
    selectSolanaConnection: () => ({ kind: 'connection' }),
    address: (value: string) => value,
    prepareStakeSolTx: mock<SolanaRuntime['prepareStakeSolTx']>(() => prepared(stakeMeta)),
    prepareUnstakeSolTx: mock<SolanaRuntime['prepareUnstakeSolTx']>(() => prepared(unstakeMeta)),
    prepareClaimSolTx: mock<SolanaRuntime['prepareClaimSolTx']>(() => prepared(withdrawMeta)),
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

const createDeps = () => {
    const blockchain = {
        getInfo: mock<TrezorBlockchainApi['getInfo']>(() =>
            Promise.resolve(
                ok({
                    url: 'https://sol1.trezor.io/',
                    name: 'Solana',
                    shortcut: 'sol',
                    testnet: false,
                    version: '1',
                    decimals: 9,
                    blockHeight: 1_000_000,
                    blockHash: 'hash',
                    network: 'mainnet-beta',
                }),
            ),
        ),
        estimateFee: mock<TrezorBlockchainApi['estimateFee']>(() =>
            Promise.resolve(
                ok({
                    blockTime: -1,
                    minFee: 5000,
                    maxFee: 1,
                    minPriorityFee: 0,
                    levels: [ESTIMATED_FEE],
                }),
            ),
        ),
        pushTransaction: mockNotExpected<TrezorBlockchainApi['pushTransaction']>('pushTransaction'),
    };

    return createMockDeps<SolanaKitBlockchainDep>({ getTrezorBlockchain: () => blockchain });
};

const compose = (payload: SolanaStepPayload) =>
    composeSolanaEverstakeNativeStep(
        {
            account,
            plan: mockStakingPlan({ operation: payload.kind }),
            step: mockStakingStep({ id: payload.kind, kind: payload.kind, payload }),
            transactions: [],
            productInfo: null,
            customFee: null,
            feeInfo: mockStakingFeeInfo(),
            stepOptions: {},
            voteAccount: VALIDATOR,
            voteAccounts: [VALIDATOR],
            sdkSource: '111',
            limits: SOLANA_EVERSTAKE_NATIVE_PRODUCT_LIMITS,
        },
        createDeps(),
    );

describe('composeSolanaEverstakeNativeStep', () => {
    it('composes a stake with its amount as the output to the account', async () => {
        const amount = stakingAmountSchema.parse('1000000000');

        const composed = await compose({ kind: 'stake', amount });

        expect(mockRuntime.prepareStakeSolTx).toHaveBeenLastCalledWith(
            expect.objectContaining({
                from: DESCRIPTOR,
                amount: '1',
                validator: VALIDATOR,
                estimatedFee: ESTIMATED_FEE,
                source: '111',
            }),
        );
        // The Max leaves the fee with its rent and the withdrawal reserve: 2.5 SOL less 0.00232538 and 0.02.
        expect(composed).toMatchObject({
            feeLevels: {
                normal: {
                    type: 'final',
                    fee: '2325380',
                    totalSpent: '1002325380',
                    max: '2477674620',
                },
            },
            outputs: [{ address: DESCRIPTOR, amount }],
            unsignedTx: { fee: ESTIMATED_FEE, meta: stakeMeta },
        });
    });

    it('refuses a stake the balance does not cover with its rent and fee', async () => {
        const composed = await compose({
            kind: 'stake',
            amount: stakingAmountSchema.parse('2499000000'),
        });

        expect(composed.feeLevels.normal).toMatchObject({
            type: 'error',
            error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
        });
    });

    it('composes an unstake above the balance, which moves stake the balance does not hold', async () => {
        const amount = stakingAmountSchema.parse('5000000000');

        const composed = await compose({ kind: 'unstake', amount });

        expect(composed.feeLevels.normal).toMatchObject({ type: 'final', max: null });
        expect(composed.outputs).toEqual([{ address: DESCRIPTOR, amount }]);
    });

    it.each([
        { hasSplitInstruction: true, review: 'device-only' },
        { hasSplitInstruction: false, review: 'app-and-device' },
    ] as const)(
        'reviews an unstake as its transaction splits, $review',
        async ({ hasSplitInstruction, review }) => {
            const meta = { ...unstakeMeta, hasSplitInstruction };
            mockRuntime.prepareUnstakeSolTx
                .mockImplementationOnce(() => prepared(meta))
                .mockImplementationOnce(() => prepared(meta));

            const composed = await compose({
                kind: 'unstake',
                amount: stakingAmountSchema.parse('5000000000'),
            });

            expect(composed.review).toBe(review);
        },
    );

    it('leaves the review of a stake and a withdrawal to the plan', async () => {
        const amount = stakingAmountSchema.parse('1000000000');

        expect((await compose({ kind: 'stake', amount })).review).toBeUndefined();
        expect((await compose({ kind: 'withdraw', amount })).review).toBeUndefined();
    });

    it('shows what an unstake capped at 16 stake accounts deactivates, not what was asked', async () => {
        // 20 accounts of 1 SOL: the runtime deactivates 16 of them for an unstake of 18 SOL.
        const cappedMeta = { ...unstakeMeta, deviceAmountLamports: '16000000000' };
        mockRuntime.prepareUnstakeSolTx
            .mockImplementationOnce(() => prepared(cappedMeta))
            .mockImplementationOnce(() => prepared(cappedMeta));

        const composed = await compose({
            kind: 'unstake',
            amount: stakingAmountSchema.parse('18000000000'),
        });

        expect(composed.outputs).toEqual([{ address: DESCRIPTOR, amount: '16000000000' }]);
    });

    it('shows what a withdrawal takes from the stake accounts, rent included', async () => {
        const composed = await compose({
            kind: 'withdraw',
            amount: stakingAmountSchema.parse('1500000000'),
        });

        expect(mockRuntime.prepareClaimSolTx).toHaveBeenLastCalledWith({
            from: DESCRIPTOR,
            connection: { kind: 'connection' },
            estimatedFee: ESTIMATED_FEE,
            voteAccounts: [VALIDATOR],
        });
        expect(composed.outputs).toEqual([{ address: DESCRIPTOR, amount: '1502282880' }]);
    });
});
