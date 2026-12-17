import {
    type StakingAmount,
    type StakingOperation,
    type StakingOperationOptions,
    type StakingPlan,
    type StakingSigningDevice,
    type StakingStep,
    stakingAmountSchema,
    toTronResourceOptions,
    toTronVoteOptions,
} from '@suite-common/earn-staking-common';
import {
    MOCK_STAKING_CALL_ID,
    mockStakingErrorReporter,
    mockStakingFeeInfo,
    mockStakingRunOnDevice,
} from '@suite-common/earn-staking-common/mocks';
import {
    MOCK_TRON_STAKING_GOLDEN_AMOUNTS,
    MOCK_TRON_STAKING_GOLDEN_BACKEND,
    MOCK_TRON_STAKING_GOLDEN_DEVICE,
    MOCK_TRON_STAKING_GOLDEN_NOW_MS,
    MOCK_TRON_STAKING_GOLDEN_RESOURCE_TYPES,
    MOCK_TRON_STAKING_GOLDEN_RESPONSES,
    MOCK_TRON_STAKING_GOLDEN_SETTINGS,
    MOCK_TRON_STAKING_GOLDEN_VOTES,
    type TronStakingGoldenCall,
    type TronStakingGoldenOperation,
    createTronStakingGoldenRecorder,
    mockTronStakingGoldenAccount,
    mockTronStakingGoldenPayloads,
} from '@suite-common/wallet-types/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import { type TrezorConnectCoreMethods, asDeviceUniquePath } from '@trezor/connect-common';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { ok } from '@trezor/type-utils';

import { TRON_NATIVE_PRODUCT_MESSAGE_SYSTEM_FEATURES } from './messageSystemFeatures';
import { type TronNativeProductDeps, createTronNativeProduct } from './product';
import { luganodesProvider } from '../../../providers/luganodes';
import { p2pProvider } from '../../../providers/p2p';

// The oracle: the calls the legacy desktop submit thunks made, recorded on the same accounts, the
// same scripted Connect replies and the same device. Every call is matched in full; the
// differences are named below: the engine's call id and the chunkify setting on the sign, and the
// alternative RPC flag on the push, which legacy passed none of.
const OPERATIONS: TronStakingGoldenOperation[] = ['freeze', 'vote', 'unstake', 'withdraw', 'claim'];

const OPERATION_BY_GOLDEN_OPERATION: Record<TronStakingGoldenOperation, StakingOperation> = {
    freeze: 'stake',
    vote: 'vote',
    unstake: 'unstake',
    withdraw: 'withdraw',
    claim: 'claim',
};

const VOTE_OPTIONS = toTronVoteOptions(
    MOCK_TRON_STAKING_GOLDEN_VOTES.map(({ address, count }) => ({ address, votes: count })),
);

const toOptions = (operation: TronStakingGoldenOperation): StakingOperationOptions => {
    const resource = MOCK_TRON_STAKING_GOLDEN_RESOURCE_TYPES[operation];

    if (operation === 'vote') return VOTE_OPTIONS;

    return resource === undefined ? {} : toTronResourceOptions(resource);
};

const toAmount = (operation: TronStakingGoldenOperation): StakingAmount | null =>
    operation === 'freeze' || operation === 'unstake'
        ? stakingAmountSchema.parse(MOCK_TRON_STAKING_GOLDEN_AMOUNTS[operation])
        : null;

const device: StakingSigningDevice = {
    ...MOCK_TRON_STAKING_GOLDEN_DEVICE,
    path: asDeviceUniquePath(MOCK_TRON_STAKING_GOLDEN_DEVICE.path),
};

const chunkify = MOCK_TRON_STAKING_GOLDEN_SETTINGS.addressDisplayType === 'chunked';

const createProduct = (operation: TronStakingGoldenOperation) => {
    const recorder = createTronStakingGoldenRecorder();
    const blockchain = {
        getInfo: mock<TrezorBlockchainApi['getInfo']>(
            recorder.record(
                'getInfo',
                ok({
                    url: MOCK_TRON_STAKING_GOLDEN_BACKEND.url,
                    name: 'Tron',
                    shortcut: 'trx',
                    testnet: false,
                    version: '1',
                    decimals: 6,
                    network: 'mainnet',
                    blockHeight: MOCK_TRON_STAKING_GOLDEN_BACKEND.blockHeight,
                    blockHash: MOCK_TRON_STAKING_GOLDEN_BACKEND.blockHash,
                }),
            ),
        ),
        pushTransaction: mock<TrezorBlockchainApi['pushTransaction']>(
            recorder.record(
                'pushTransaction',
                ok({ txid: MOCK_TRON_STAKING_GOLDEN_RESPONSES.txids[operation] }),
            ),
        ),
    };
    const connect = {
        tronComposeTransaction: mock<TrezorConnectCoreMethods['tronComposeTransaction']>(
            recorder.record(
                'tronComposeTransaction',
                ok(MOCK_TRON_STAKING_GOLDEN_RESPONSES.composedTransactions[operation]),
            ),
        ),
        tronSignTransaction: mock<TrezorConnectCoreMethods['tronSignTransaction']>(
            recorder.record(
                'tronSignTransaction',
                ok(MOCK_TRON_STAKING_GOLDEN_RESPONSES.signedTransactions[operation]),
            ),
        ),
    };
    const errorReporter = mockStakingErrorReporter();
    // The reporter of earn-staking-api posts this call, which its own test pins; here it is
    // recorded as legacy made it, against the vote's report in the fixture.
    const reportTronVoteTxid = async (txid: string) => {
        await recorder.record(
            'reportStakingTxIds',
            {},
        )({
            body: { txid, network: 'tron', kind: 'vote' },
        });

        return { success: true } as const;
    };
    const product = createTronNativeProduct({
        networkSymbol: asNetworkSymbol('trx'),
        providers: [luganodesProvider, p2pProvider],
        messageSystemFeatures: TRON_NATIVE_PRODUCT_MESSAGE_SYSTEM_FEATURES,
        ...createMockDeps<Omit<TronNativeProductDeps, 'errorReporter'>>({
            getTronStakingStats: null,
            getTrezorConnect: () => connect,
            getTrezorBlockchain: () => blockchain,
            reportTronVoteTxid,
        }),
        errorReporter,
    });

    return { product, recorder, errorReporter };
};

type RunStepParams = {
    operation: TronStakingGoldenOperation;
    product: ReturnType<typeof createProduct>['product'];
    recorder: ReturnType<typeof createProduct>['recorder'];
    step: StakingStep;
    plan: StakingPlan;
    stepOptions?: StakingOperationOptions;
};

const runStep = async ({
    operation,
    product,
    recorder,
    step,
    plan,
    stepOptions = {},
}: RunStepParams) => {
    const account = mockTronStakingGoldenAccount(operation);
    const stepParams = { account, plan, step, transactions: [], productInfo: null };

    const composedStep = await product.composeStep({
        ...stepParams,
        customFee: null,
        feeInfo: mockStakingFeeInfo(),
        stepOptions,
    });
    const compose = recorder.take();

    const signedStep = await product.signStep({
        ...stepParams,
        composedStep,
        feeLevel: 'normal',
        reportDetails: () => {},
        getAccount: () => stepParams.account,
        getTransactions: () => [],
        runOnDevice: mockStakingRunOnDevice({ device, chunkify }),
    });
    const sign = recorder.take();

    const broadcast = await product.broadcastStep({
        ...stepParams,
        composedStep,
        feeLevel: 'normal',
        signedStep,
        isMevProtectionEnabled: MOCK_TRON_STAKING_GOLDEN_SETTINGS.mevProtection,
    });
    const afterSign = recorder.take();
    const report = afterSign.filter(call => call.method === 'reportStakingTxIds');
    const push = afterSign.filter(call => call.method === 'pushTransaction');

    expect(afterSign).toEqual([...report, ...push]);

    return { composedStep, signedStep, broadcast, compose, sign, report, push };
};

const runProduct = async (operation: TronStakingGoldenOperation) => {
    const { product, recorder, errorReporter } = createProduct(operation);
    const account = mockTronStakingGoldenAccount(operation);
    const position = product.getPosition({ account, productInfo: null, transactions: [] });
    const plan = await product.planOperation({
        account,
        position,
        productInfo: null,
        operation: OPERATION_BY_GOLDEN_OPERATION[operation],
        amount: toAmount(operation),
        options: toOptions(operation),
    });
    const [step] = plan.steps;

    if (step === undefined) throw new Error(`The ${operation} plan has no step.`);

    return { ...(await runStep({ operation, product, recorder, step, plan })), errorReporter };
};

const withoutParams = (call: TronStakingGoldenCall, keys: string[]): TronStakingGoldenCall => {
    if (typeof call.params !== 'object' || call.params === null) return call;

    const params = Object.fromEntries(
        Object.entries(call.params).filter(([key]) => !keys.includes(key)),
    );

    return { method: call.method, params };
};

const withoutEngineParams = (call: TronStakingGoldenCall) =>
    withoutParams(call, ['callId', 'chunkify']);

const withoutPushParams = (call: TronStakingGoldenCall) =>
    withoutParams(call, ['disableAlternativeRPC']);

// Legacy left the bandwidth a vote spent off its placeholder, alone among the five; the kit's one
// rule names it on every transaction the daily allotment paid, so the detail shows it for a vote too.
const expectedPendingTransaction = (operation: TronStakingGoldenOperation) => {
    const { pendingTransaction } = mockTronStakingGoldenPayloads[operation];

    if (operation !== 'vote') return pendingTransaction;

    const { tronSpecific, ...rest } = pendingTransaction as {
        tronSpecific: Record<string, unknown>;
    };

    return {
        ...rest,
        tronSpecific: {
            ...tronSpecific,
            bandwidthUsage: String(
                MOCK_TRON_STAKING_GOLDEN_RESPONSES.composedTransactions.vote.bandwidth,
            ),
        },
    };
};

describe('tron native golden payloads', () => {
    beforeAll(() => {
        jest.useFakeTimers().setSystemTime(MOCK_TRON_STAKING_GOLDEN_NOW_MS);
    });

    afterAll(() => {
        jest.useRealTimers();
    });

    describe.each(OPERATIONS)('%s', operation => {
        it('makes the calls the legacy desktop submit made', async () => {
            const { compose, sign, report, push, signedStep, errorReporter } =
                await runProduct(operation);
            const golden = mockTronStakingGoldenPayloads[operation];

            expect(compose).toEqual(golden.compose);
            expect(sign.map(withoutEngineParams)).toEqual(golden.sign);
            expect(sign.at(-1)?.params).toMatchObject({ callId: MOCK_STAKING_CALL_ID, chunkify });
            expect(report).toEqual(golden.report);
            expect(push.map(withoutPushParams)).toEqual(golden.push);
            expect(push[0]?.params).toMatchObject({
                disableAlternativeRPC: !MOCK_TRON_STAKING_GOLDEN_SETTINGS.mevProtection,
            });
            expect(signedStep).toEqual({
                serializedTx: golden.signedTransaction,
                details: {
                    kind: 'tron',
                    txid: MOCK_TRON_STAKING_GOLDEN_RESPONSES.txids[operation],
                },
            });
            expect(errorReporter.captureException).not.toHaveBeenCalled();
        });

        it('returns the placeholder the legacy submit added', async () => {
            const { broadcast } = await runProduct(operation);

            expect(broadcast).toEqual({
                txid: MOCK_TRON_STAKING_GOLDEN_RESPONSES.txids[operation],
                pendingTransaction: expectedPendingTransaction(operation),
            });
        });
    });

    it('votes within the stake plan as the legacy vote did, with the allocation given at compose', async () => {
        const { product, recorder } = createProduct('vote');
        const freezeAccount = mockTronStakingGoldenAccount('freeze');
        const plan = await product.planOperation({
            account: freezeAccount,
            position: null,
            productInfo: null,
            operation: 'stake',
            amount: toAmount('freeze'),
            options: toOptions('freeze'),
        });
        const [, voteStep] = plan.steps;

        if (voteStep === undefined) throw new Error('The stake plan has no vote step.');

        // The freeze confirmed meanwhile: the vote composes on the frozen account.
        const { compose, sign, report, push, broadcast } = await runStep({
            operation: 'vote',
            product,
            recorder,
            step: voteStep,
            plan,
            stepOptions: VOTE_OPTIONS,
        });
        const golden = mockTronStakingGoldenPayloads.vote;

        expect(compose).toEqual(golden.compose);
        expect(sign.map(withoutEngineParams)).toEqual(golden.sign);
        expect(report).toEqual(golden.report);
        expect(push.map(withoutPushParams)).toEqual(golden.push);
        expect(broadcast.pendingTransaction).toEqual(expectedPendingTransaction('vote'));
    });
});
