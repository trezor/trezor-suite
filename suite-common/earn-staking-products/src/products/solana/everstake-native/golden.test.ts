import {
    type StakingOperation,
    type StakingSigningDevice,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    MOCK_STAKING_CALL_ID,
    mockStakingFeeInfo,
    mockStakingRunOnDevice,
} from '@suite-common/earn-staking-common/mocks';
import {
    MOCK_SOLANA_STAKING_GOLDEN_AMOUNTS,
    MOCK_SOLANA_STAKING_GOLDEN_BACKEND,
    MOCK_SOLANA_STAKING_GOLDEN_DEVICE,
    MOCK_SOLANA_STAKING_GOLDEN_NOW,
    MOCK_SOLANA_STAKING_GOLDEN_RESPONSES,
    MOCK_SOLANA_STAKING_GOLDEN_RPC,
    MOCK_SOLANA_STAKING_GOLDEN_SCENARIOS,
    MOCK_SOLANA_STAKING_GOLDEN_SETTINGS,
    type SolanaStakingGoldenCall,
    type SolanaStakingGoldenConnection,
    type SolanaStakingGoldenOperation,
    type SolanaStakingGoldenPlatform,
    createSolanaStakingGoldenRecorder,
    mockSolanaStakingGoldenAccount,
    mockSolanaStakingGoldenConnection,
    mockSolanaStakingGoldenPayloads,
} from '@suite-common/wallet-types/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import { type TrezorConnectCoreMethods, asDeviceUniquePath } from '@trezor/connect-common';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import type * as solanaRuntime from '@trezor/network-solana/runtime';
import { ok } from '@trezor/type-utils';

import {
    type SolanaEverstakeNativeProductDeps,
    createSolanaEverstakeNativeProduct,
} from './product';
import { getSolanaStakingUserAgent } from '../../../kits/solana/connection';
import { everstakeProvider } from '../../../providers/everstake';

// The oracle: the calls the legacy desktop actions and mobile thunks made, recorded on the same
// inputs with the same runtime builders, the same scripted chain and the same clock. The two
// platforms differ in the SDK source alone, so every call of each is matched in full. What the
// kit does differently is named below: it reads the backend URL through getInfo, where desktop
// read the reducer, and opens one connection per compose where legacy opened one per build.
type SolanaRuntime = typeof solanaRuntime;

const OPERATIONS: SolanaStakingGoldenOperation[] = [
    'stake',
    'unstake',
    'unstakeWithSplit',
    'withdraw',
];

const SDK_SOURCE_BY_PLATFORM: Record<SolanaStakingGoldenPlatform, string> = {
    desktop: '1',
    mobile: '111',
};

const OPERATION_BY_GOLDEN_OPERATION: Record<SolanaStakingGoldenOperation, StakingOperation> = {
    stake: 'stake',
    unstake: 'unstake',
    unstakeWithSplit: 'unstake',
    withdraw: 'withdraw',
};

let mockConnection: SolanaStakingGoldenConnection = mockSolanaStakingGoldenConnection('none');

const mockConnectionCalls: (string | undefined)[][] = [];

const mockSelectSolanaConnection = (url?: string, userAgent?: string) => {
    mockConnectionCalls.push([url, userAgent]);

    return mockConnection;
};

// The connection factory alone is replaced: the builders run on the scripted chain state.
jest.mock('@trezor/network-solana/runtime', () => ({
    __esModule: true,
    default: async () => ({
        ...(await jest.requireActual<SolanaRuntime>('@trezor/network-solana/runtime').default()),
        selectSolanaConnection: mockSelectSolanaConnection,
    }),
}));

const device: StakingSigningDevice = {
    ...MOCK_SOLANA_STAKING_GOLDEN_DEVICE,
    path: asDeviceUniquePath(MOCK_SOLANA_STAKING_GOLDEN_DEVICE.path),
};

type RunParams = {
    platform: SolanaStakingGoldenPlatform;
    operation: SolanaStakingGoldenOperation;
};

const runProduct = async ({ platform, operation }: RunParams) => {
    const account = mockSolanaStakingGoldenAccount(operation);
    const recorder = createSolanaStakingGoldenRecorder();
    const blockchain = {
        // Not recorded: the kit's way to the backend URL, which the legacy desktop compose read
        // from the blockchain reducer and the mobile one from the same call.
        getInfo: mock<TrezorBlockchainApi['getInfo']>(() =>
            Promise.resolve(
                ok({
                    url: MOCK_SOLANA_STAKING_GOLDEN_BACKEND.url,
                    name: 'Solana',
                    shortcut: 'sol',
                    testnet: false,
                    version: '1',
                    decimals: 9,
                    blockHeight: MOCK_SOLANA_STAKING_GOLDEN_BACKEND.blockHeight,
                    blockHash: MOCK_SOLANA_STAKING_GOLDEN_RPC.blockhash,
                    network: 'mainnet-beta',
                }),
            ),
        ),
        estimateFee: mock<TrezorBlockchainApi['estimateFee']>(
            recorder.record(
                'estimateFee',
                ok({
                    blockTime: -1,
                    minFee: 5000,
                    maxFee: 1_000_000_000,
                    minPriorityFee: 0,
                    levels: [MOCK_SOLANA_STAKING_GOLDEN_RESPONSES.estimatedFee],
                }),
            ),
        ),
        pushTransaction: mock<TrezorBlockchainApi['pushTransaction']>(
            recorder.record(
                'pushTransaction',
                ok({ txid: MOCK_SOLANA_STAKING_GOLDEN_RESPONSES.txid }),
            ),
        ),
    };
    const connect = {
        solanaSignTransaction: mock<TrezorConnectCoreMethods['solanaSignTransaction']>(
            recorder.record(
                'solanaSignTransaction',
                ok({ signature: MOCK_SOLANA_STAKING_GOLDEN_RESPONSES.signature }),
            ),
        ),
    };
    const product = createSolanaEverstakeNativeProduct({
        networkSymbol: asNetworkSymbol('sol'),
        provider: everstakeProvider,
        messageSystemFeatures: {},
        sdkSource: SDK_SOURCE_BY_PLATFORM[platform],
        ...createMockDeps<SolanaEverstakeNativeProductDeps>({
            getStakingStats: null,
            getTrezorConnect: () => connect,
            getTrezorBlockchain: () => blockchain,
        }),
    });

    mockConnection = mockSolanaStakingGoldenConnection(
        MOCK_SOLANA_STAKING_GOLDEN_SCENARIOS[operation],
    );
    mockConnectionCalls.splice(0);

    const position = product.getPosition({ account, productInfo: null, transactions: [] });
    const plan = await product.planOperation({
        account,
        position,
        productInfo: null,
        operation: OPERATION_BY_GOLDEN_OPERATION[operation],
        amount:
            operation === 'withdraw'
                ? null
                : stakingAmountSchema.parse(MOCK_SOLANA_STAKING_GOLDEN_AMOUNTS[operation]),
        options: {},
    });
    const [step] = plan.steps;

    if (step === undefined) throw new Error(`The ${operation} plan has no step.`);

    const stepParams = { account, plan, step, transactions: [], productInfo: null };
    const composedStep = await product.composeStep({
        ...stepParams,
        customFee: null,
        feeInfo: mockStakingFeeInfo(),
        stepOptions: {},
    });
    const compose = recorder.take();
    const signedStep = await product.signStep({
        ...stepParams,
        composedStep,
        feeLevel: 'normal',
        reportDetails: () => {},
        getAccount: () => stepParams.account,
        getTransactions: () => [],
        runOnDevice: mockStakingRunOnDevice({
            device,
            chunkify: MOCK_SOLANA_STAKING_GOLDEN_SETTINGS.addressDisplayType === 'chunked',
        }),
    });
    const sign = recorder.take();
    const broadcast = await product.broadcastStep({
        ...stepParams,
        composedStep,
        feeLevel: 'normal',
        signedStep,
        isMevProtectionEnabled: MOCK_SOLANA_STAKING_GOLDEN_SETTINGS.mevProtection,
    });
    const push = recorder.take();

    return {
        step,
        composedStep,
        signedStep,
        broadcast,
        compose,
        sign,
        push,
        connections: mockConnectionCalls.slice(),
    };
};

// The kit passes the engine's call id, so a cancel interrupts the device call alone; legacy passed
// none. The call id is checked apart.
const withoutCallId = (call: SolanaStakingGoldenCall): SolanaStakingGoldenCall => {
    if (typeof call.params !== 'object' || call.params === null) return call;

    const { callId: _callId, ...params } = call.params as Record<string, unknown>;

    return { method: call.method, params };
};

describe('solana delegation golden payloads', () => {
    beforeEach(() => {
        jest.useFakeTimers({ now: MOCK_SOLANA_STAKING_GOLDEN_NOW });
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    describe.each(OPERATIONS)('%s', operation => {
        it('makes the calls the legacy mobile thunks made', async () => {
            const { compose, sign, push, signedStep, broadcast } = await runProduct({
                platform: 'mobile',
                operation,
            });
            const golden = mockSolanaStakingGoldenPayloads.mobile[operation];

            expect(compose).toEqual(golden.compose);
            expect(sign.map(withoutCallId)).toEqual(golden.sign);
            expect(sign.at(-1)?.params).toMatchObject({ callId: MOCK_STAKING_CALL_ID });
            expect(signedStep).toEqual({
                serializedTx: golden.signedTransaction,
                details: null,
                signedPayload: {
                    lastValidBlockHeight: MOCK_SOLANA_STAKING_GOLDEN_RPC.lastValidBlockHeight,
                },
            });
            expect(push).toEqual(golden.push);
            expect(broadcast.pendingTransaction).toEqual(golden.pendingTransaction);
        });

        it('makes the calls the legacy desktop actions made and pushes as mobile did', async () => {
            const { compose, sign, push, signedStep, broadcast } = await runProduct({
                platform: 'desktop',
                operation,
            });
            const golden = mockSolanaStakingGoldenPayloads.desktop[operation];

            expect(compose).toEqual(golden.compose);
            expect(sign.map(withoutCallId)).toEqual(golden.sign);
            expect(sign.at(-1)?.params).toMatchObject({ callId: MOCK_STAKING_CALL_ID });
            expect(signedStep).toEqual({
                serializedTx: golden.signedTransaction,
                details: null,
                signedPayload: {
                    lastValidBlockHeight: MOCK_SOLANA_STAKING_GOLDEN_RPC.lastValidBlockHeight,
                },
            });
            // The desktop push is not recorded: it sent the same fields as the mobile one.
            expect(push).toEqual([
                {
                    method: 'pushTransaction',
                    params: {
                        tx: golden.signedTransaction,
                        coin: 'sol',
                        disableAlternativeRPC: !MOCK_SOLANA_STAKING_GOLDEN_SETTINGS.mevProtection,
                    },
                },
            ]);
            expect(broadcast.pendingTransaction).toEqual(golden.pendingTransaction);
        });

        it('opens the backend connection as legacy did, once per compose and once per sign', async () => {
            const { connections } = await runProduct({ platform: 'desktop', operation });

            expect(connections).toEqual(
                Array.from({ length: 2 }, () => [
                    MOCK_SOLANA_STAKING_GOLDEN_BACKEND.url,
                    getSolanaStakingUserAgent(),
                ]),
            );
        });
    });

    it('returns the txid the backend reported', async () => {
        const { broadcast } = await runProduct({ platform: 'desktop', operation: 'stake' });

        expect(broadcast.txid).toBe(MOCK_SOLANA_STAKING_GOLDEN_RESPONSES.txid);
    });

    it('reviews the split unstake on the device alone and the whole one in the app', async () => {
        const split = await runProduct({ platform: 'desktop', operation: 'unstakeWithSplit' });
        const whole = await runProduct({ platform: 'desktop', operation: 'unstake' });

        expect(split.step.review).toBe('device-only');
        expect(whole.step.review).toBe('app-and-device');
    });

    it('shows a withdrawal as the composed amount, rent included', async () => {
        const { composedStep } = await runProduct({ platform: 'desktop', operation: 'withdraw' });

        expect(composedStep.outputs).toEqual([
            {
                address: mockSolanaStakingGoldenAccount('withdraw').descriptor,
                amount: `${1_500_000_000 + MOCK_SOLANA_STAKING_GOLDEN_RPC.rentExemptReserve}`,
            },
        ]);
    });
});
