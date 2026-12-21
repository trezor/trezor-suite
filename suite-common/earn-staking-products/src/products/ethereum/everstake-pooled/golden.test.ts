import {
    type StakingFeeInfo,
    type StakingSigningDevice,
    stakingAmountSchema,
    stakingFeeInfoSchema,
} from '@suite-common/earn-staking-common';
import {
    MOCK_STAKING_CALL_ID,
    mockStakingRunOnDevice,
} from '@suite-common/earn-staking-common/mocks';
import {
    type EthereumStakingGoldenCall,
    type EthereumStakingGoldenOperation,
    type EthereumStakingGoldenPlatform,
    MOCK_ETHEREUM_STAKING_GOLDEN_AMOUNTS,
    MOCK_ETHEREUM_STAKING_GOLDEN_DEVICE,
    MOCK_ETHEREUM_STAKING_GOLDEN_FEE_INFO,
    MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES,
    MOCK_ETHEREUM_STAKING_GOLDEN_SCENARIOS,
    MOCK_ETHEREUM_STAKING_GOLDEN_SETTINGS,
    createEthereumStakingGoldenRecorder,
    mockEthereumStakingAccount,
    mockEthereumStakingGoldenPayloads,
} from '@suite-common/wallet-types/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import { type TrezorConnectCoreMethods, asDeviceUniquePath } from '@trezor/connect-common';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { ok } from '@trezor/type-utils';

import {
    type EthereumEverstakePooledProductDeps,
    createEthereumEverstakePooledProduct,
} from './product';

// The oracle: the calls the legacy desktop actions and mobile thunks made, recorded on the same
// inputs. The kit follows the mobile path, which signs the composed call after verifying its
// calldata and the live pool rather than building and estimating it again, so every mobile call
// is matched in full; of the desktop path the device call and the gas estimate are matched, and
// the two calls the kit does not make are named below.
const OPERATIONS: EthereumStakingGoldenOperation[] = ['stake', 'unstake', 'withdraw'];

const SDK_SOURCE_BY_PLATFORM: Record<EthereumStakingGoldenPlatform, string> = {
    desktop: '1',
    mobile: '111',
};

// Desktop passes the chunkify setting; mobile passed nothing.
const CHUNKIFY_BY_PLATFORM: Record<EthereumStakingGoldenPlatform, boolean> = {
    desktop: true,
    mobile: false,
};

// The rates of the legacy fee info, as the engine hands them to the kit.
const feeInfo: StakingFeeInfo = stakingFeeInfoSchema.parse({
    levels: MOCK_ETHEREUM_STAKING_GOLDEN_FEE_INFO.levels.map(
        ({ label, feePerUnit, maxFeePerGas, maxPriorityFeePerGas }) => ({
            label,
            feePerUnit,
            maxFeePerGas,
            maxPriorityFeePerGas,
        }),
    ),
});

const device: StakingSigningDevice = {
    ...MOCK_ETHEREUM_STAKING_GOLDEN_DEVICE,
    path: asDeviceUniquePath(MOCK_ETHEREUM_STAKING_GOLDEN_DEVICE.path),
};

type RunParams = {
    platform: EthereumStakingGoldenPlatform;
    operation: EthereumStakingGoldenOperation;
};

const runProduct = async ({ platform, operation }: RunParams) => {
    const account = mockEthereumStakingAccount(MOCK_ETHEREUM_STAKING_GOLDEN_SCENARIOS[operation]);
    const recorder = createEthereumStakingGoldenRecorder();
    const blockchain = {
        estimateFee: mock<TrezorBlockchainApi['estimateFee']>(
            recorder.record(
                'estimateFee',
                ok({
                    blockTime: 12,
                    minFee: 1,
                    maxFee: 100,
                    minPriorityFee: 1,
                    levels: [
                        {
                            feePerUnit: '20000000000',
                            feeLimit: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.estimatedGasLimit,
                        },
                    ],
                }),
            ),
        ),
        getAccountInfo: mock<TrezorBlockchainApi['getAccountInfo']>(
            recorder.record(
                'getAccountInfo',
                ok({
                    descriptor: account.descriptor,
                    balance: account.balance,
                    availableBalance: account.availableBalance,
                    empty: false,
                    history: { total: 1, unconfirmed: 0 },
                    misc: {
                        ...account.misc,
                        confirmedNonce: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.confirmedNonce,
                    },
                }),
            ),
        ),
        pushTransaction: mock<TrezorBlockchainApi['pushTransaction']>(
            recorder.record(
                'pushTransaction',
                ok({ txid: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.txid }),
            ),
        ),
    };
    const connect = {
        ethereumSignTransaction: mock<TrezorConnectCoreMethods['ethereumSignTransaction']>(
            recorder.record(
                'ethereumSignTransaction',
                ok({
                    v: '0x0',
                    r: '0x1',
                    s: '0x2',
                    serializedTx: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.serializedTx,
                }),
            ),
        ),
    };
    const product = createEthereumEverstakePooledProduct({
        networkSymbol: asNetworkSymbol('eth'),
        sdkSource: SDK_SOURCE_BY_PLATFORM[platform],
        ...createMockDeps<EthereumEverstakePooledProductDeps>({
            getStakingStats: null,
            getEthereumValidatorsQueue: null,
            getTrezorConnect: () => connect,
            getTrezorBlockchain: () => blockchain,
        }),
    });

    const position = product.getPosition({ account, productInfo: null, transactions: [] });
    const plan = await product.planOperation({
        account,
        position,
        productInfo: null,
        operation,
        amount:
            operation === 'withdraw'
                ? null
                : stakingAmountSchema.parse(MOCK_ETHEREUM_STAKING_GOLDEN_AMOUNTS[operation]),
        options: {},
    });
    const [step] = plan.steps;

    if (step === undefined) throw new Error(`The ${operation} plan has no step.`);

    const stepParams = { account, plan, step, transactions: [], productInfo: null };
    const composedStep = await product.composeStep({
        ...stepParams,
        customFee: null,
        feeInfo,
        stepOptions: {},
    });
    const compose = recorder.take();
    const signedStep = await product.signStep({
        ...stepParams,
        composedStep,
        feeLevel: 'normal',
        reportDetails: () => {},
        getAccount: () => account,
        getTransactions: () => [],
        runOnDevice: mockStakingRunOnDevice({ device, chunkify: CHUNKIFY_BY_PLATFORM[platform] }),
    });
    const sign = recorder.take();
    const broadcast = await product.broadcastStep({
        ...stepParams,
        composedStep,
        feeLevel: 'normal',
        signedStep,
        isMevProtectionEnabled: MOCK_ETHEREUM_STAKING_GOLDEN_SETTINGS.mevProtection,
    });
    const push = recorder.take();

    return { compose, sign, push, signedStep, broadcast };
};

// Mobile passed no chunkify at all, where the kit always passes the setting.
const withoutChunkify = (call: EthereumStakingGoldenCall): EthereumStakingGoldenCall => {
    if (
        call.method !== 'ethereumSignTransaction' ||
        typeof call.params !== 'object' ||
        call.params === null ||
        !('chunkify' in call.params)
    ) {
        return call;
    }

    const { chunkify: _chunkify, ...params } = call.params;

    return { method: call.method, params };
};

// The kit passes the engine's call id, so a cancel interrupts the device call alone; legacy passed
// none. The call id is checked apart.
const withoutCallId = (call: EthereumStakingGoldenCall | undefined) => {
    if (call === undefined || typeof call.params !== 'object' || call.params === null) {
        return call;
    }

    const { callId: _callId, ...params } = call.params as Record<string, unknown>;

    return { method: call.method, params };
};

const methodsOf = (calls: readonly EthereumStakingGoldenCall[]) => calls.map(call => call.method);

const accountInfoCallsOf = (calls: readonly EthereumStakingGoldenCall[]) =>
    calls
        .filter(call => call.method === 'getAccountInfo')
        .toSorted((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));

describe('ethereum pooled golden payloads', () => {
    describe.each(OPERATIONS)('%s', operation => {
        it('makes the calls the legacy mobile thunks made', async () => {
            const { compose, sign, push, signedStep, broadcast } = await runProduct({
                platform: 'mobile',
                operation,
            });
            const golden = mockEthereumStakingGoldenPayloads.mobile[operation];

            expect(compose).toEqual(golden.compose);
            expect(sign.map(call => withoutChunkify(withoutCallId(call) ?? call))).toEqual(
                golden.sign,
            );
            expect(sign.at(-1)?.params).toMatchObject({ callId: MOCK_STAKING_CALL_ID });
            expect(push).toEqual(golden.push);
            expect(signedStep).toEqual({
                serializedTx: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.serializedTx,
                details: {
                    kind: 'ethereum',
                    nonce: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.confirmedNonce,
                },
            });
            expect(broadcast).toMatchObject({
                txid: MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.txid,
                pendingTransaction: {
                    type: 'sent',
                    ethereumSpecific: {
                        nonce: Number(MOCK_ETHEREUM_STAKING_GOLDEN_RESPONSES.confirmedNonce),
                    },
                },
            });
        });

        it('signs what the legacy desktop actions signed, estimating once and checking the pool at signing', async () => {
            const { compose, sign } = await runProduct({ platform: 'desktop', operation });
            const golden = mockEthereumStakingGoldenPayloads.desktop[operation];

            // Desktop checked the pool inside its compose and estimated the gas again at
            // signing; the kit checks the pool at signing and never estimates twice.
            expect(methodsOf(compose)).toEqual(['estimateFee']);
            expect(compose.at(-1)).toEqual(golden.compose.at(-1));
            expect(methodsOf(sign)).toEqual(
                methodsOf(golden.sign).filter(method => method !== 'estimateFee'),
            );
            expect(accountInfoCallsOf(sign)).toEqual(accountInfoCallsOf(golden.sign));
            expect(withoutCallId(sign.at(-1))).toEqual(golden.sign.at(-1));
        });
    });
});
