import {
    type CardanoDrepOption,
    type StakingOperation,
    type StakingOperationOptions,
    type StakingSigningDevice,
    toCardanoDrepOptions,
} from '@suite-common/earn-staking-common';
import {
    MOCK_STAKING_CALL_ID,
    mockStakingFeeInfo,
    mockStakingProductInfo,
    mockStakingRunOnDevice,
} from '@suite-common/earn-staking-common/mocks';
import {
    type CardanoStakingGoldenCall,
    type CardanoStakingGoldenOperation,
    type CardanoStakingGoldenVote,
    MOCK_CARDANO_STAKING_GOLDEN_BACKEND,
    MOCK_CARDANO_STAKING_GOLDEN_DEVICE,
    MOCK_CARDANO_STAKING_GOLDEN_POOLS,
    MOCK_CARDANO_STAKING_GOLDEN_PROTOCOL_PARAMETERS,
    MOCK_CARDANO_STAKING_GOLDEN_RESPONSES,
    MOCK_CARDANO_STAKING_GOLDEN_SETTINGS,
    MOCK_CARDANO_STAKING_GOLDEN_VOTES,
    createCardanoStakingGoldenRecorder,
    mockCardanoStakingGoldenAccount,
    mockCardanoStakingGoldenPayloads,
} from '@suite-common/wallet-types/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import { type TrezorConnectCoreMethods, asDeviceUniquePath } from '@trezor/connect-common';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import {
    CARDANO_ALWAYS_ABSTAIN_DREP_ID,
    CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID,
} from '@trezor/network-cardano-suite-common';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { exhaustive, ok } from '@trezor/type-utils';

import {
    type CardanoEverstakeNativeProductDeps,
    createCardanoEverstakeNativeProduct,
} from './product';
import { EVERSTAKE_CARDANO_DREP_ID, everstakeProvider } from '../../../providers/everstake';
import { CARDANO_EVERSTAKE_NATIVE_MESSAGE_SYSTEM_FEATURES } from '../messageSystemFeatures';

// The oracle: the calls the legacy desktop actions made, recorded on the same accounts, the same
// scripted plans and the same device. Every compose and sign call is matched in full; the one
// difference is named below: the kit reads the protocol parameters through getInfo, where the
// legacy compose read the blockchain reducer, so that call is not in the recordings.
const OPERATIONS: CardanoStakingGoldenOperation[] = [
    'stake',
    'stakeWithEverstakeDrep',
    'stakeWithCustomDrep',
    'restakeKeepingVote',
    'unstake',
    'unstakeWithoutRewards',
    'claim',
    'vote',
];

const OPERATION_BY_GOLDEN_OPERATION: Record<CardanoStakingGoldenOperation, StakingOperation> = {
    stake: 'stake',
    stakeWithEverstakeDrep: 'stake',
    stakeWithCustomDrep: 'stake',
    restakeKeepingVote: 'stake',
    unstake: 'unstake',
    unstakeWithoutRewards: 'unstake',
    claim: 'claim',
    vote: 'vote',
};

// The DRep options the form passes for the legacy choices.
const toDrepOption = (vote: CardanoStakingGoldenVote): CardanoDrepOption => {
    switch (vote.kind) {
        case 'abstain':
            return { kind: 'drep', drepId: CARDANO_ALWAYS_ABSTAIN_DREP_ID };
        case 'no-confidence':
            return { kind: 'drep', drepId: CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID };
        case 'everstake':
            return { kind: 'drep', drepId: EVERSTAKE_CARDANO_DREP_ID };
        case 'custom':
            return { kind: 'drep', drepId: vote.drepId };
        case 'current':
            return { kind: 'current' };
        default:
            return exhaustive(vote);
    }
};

const toOptions = (operation: CardanoStakingGoldenOperation): StakingOperationOptions =>
    OPERATION_BY_GOLDEN_OPERATION[operation] === 'stake' ||
    OPERATION_BY_GOLDEN_OPERATION[operation] === 'vote'
        ? toCardanoDrepOptions(toDrepOption(MOCK_CARDANO_STAKING_GOLDEN_VOTES[operation]))
        : {};

const productInfo = mockStakingProductInfo({
    targets: MOCK_CARDANO_STAKING_GOLDEN_POOLS.map(({ id, name, apy, saturation }) => ({
        address: id,
        providerId: everstakeProvider.id,
        name,
        rate: apy,
        saturation,
    })),
});

const device: StakingSigningDevice = {
    ...MOCK_CARDANO_STAKING_GOLDEN_DEVICE,
    path: asDeviceUniquePath(MOCK_CARDANO_STAKING_GOLDEN_DEVICE.path),
};

const runProduct = async (operation: CardanoStakingGoldenOperation) => {
    const account = mockCardanoStakingGoldenAccount(operation);
    const recorder = createCardanoStakingGoldenRecorder();
    const blockchain = {
        // Not recorded: the kit's way to the protocol parameters, which the legacy compose read
        // from the blockchain reducer.
        getInfo: mock<TrezorBlockchainApi['getInfo']>(() =>
            Promise.resolve(
                ok({
                    url: MOCK_CARDANO_STAKING_GOLDEN_BACKEND.url,
                    name: 'Cardano',
                    shortcut: 'ada',
                    testnet: false,
                    version: '1',
                    decimals: 6,
                    blockHeight: MOCK_CARDANO_STAKING_GOLDEN_BACKEND.blockHeight,
                    blockHash: 'hash',
                    network: 'mainnet',
                    cardanoProtocolParameters: MOCK_CARDANO_STAKING_GOLDEN_PROTOCOL_PARAMETERS,
                }),
            ),
        ),
        pushTransaction: mock<TrezorBlockchainApi['pushTransaction']>(
            recorder.record(
                'pushTransaction',
                ok({ txid: MOCK_CARDANO_STAKING_GOLDEN_RESPONSES.txid }),
            ),
        ),
    };
    const composeTransaction = mock<TrezorConnectCoreMethods['cardanoComposeTransaction']>(
        recorder.record(
            'cardanoComposeTransaction',
            ok([MOCK_CARDANO_STAKING_GOLDEN_RESPONSES.plans[operation]]),
        ),
    );
    // The Connect sign is overloaded, which the typed mock helper cannot represent.
    const signTransaction = jest.fn();
    signTransaction.mockImplementation(
        recorder.record(
            'cardanoSignTransaction',
            ok({
                hash: MOCK_CARDANO_STAKING_GOLDEN_RESPONSES.plans[operation].unsignedTx.hash,
                witnesses: [],
                serializedTx: MOCK_CARDANO_STAKING_GOLDEN_RESPONSES.signedTransactions[operation],
            }),
        ),
    );
    const connect: Pick<
        TrezorConnectCoreMethods,
        'cardanoComposeTransaction' | 'cardanoSignTransaction'
    > = { cardanoComposeTransaction: composeTransaction, cardanoSignTransaction: signTransaction };
    const product = createCardanoEverstakeNativeProduct({
        networkSymbol: asNetworkSymbol('ada'),
        provider: everstakeProvider,
        messageSystemFeatures: CARDANO_EVERSTAKE_NATIVE_MESSAGE_SYSTEM_FEATURES,
        ...createMockDeps<CardanoEverstakeNativeProductDeps>({
            getCardanoPools: null,
            getTrezorConnect: () => connect,
            getTrezorBlockchain: () => blockchain,
        }),
    });

    const position = product.getPosition({ account, productInfo, transactions: [] });
    const plan = await product.planOperation({
        account,
        position,
        productInfo,
        operation: OPERATION_BY_GOLDEN_OPERATION[operation],
        amount: null,
        options: toOptions(operation),
    });
    const [step] = plan.steps;

    if (step === undefined) throw new Error(`The ${operation} plan has no step.`);

    const stepParams = { account, plan, step, transactions: [], productInfo };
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
            chunkify: MOCK_CARDANO_STAKING_GOLDEN_SETTINGS.addressDisplayType === 'chunked',
        }),
    });
    const sign = recorder.take();
    const broadcast = await product.broadcastStep({
        ...stepParams,
        composedStep,
        feeLevel: 'normal',
        signedStep,
        isMevProtectionEnabled: MOCK_CARDANO_STAKING_GOLDEN_SETTINGS.mevProtection,
    });
    const push = recorder.take();

    return { step, composedStep, signedStep, broadcast, compose, sign, push, blockchain };
};

// The kit passes the engine's call id, so a cancel interrupts the device call alone, and the
// chunkify setting, as the send form and the other kits do; legacy passed neither. Both are checked
// apart.
const withoutEngineParams = (call: CardanoStakingGoldenCall): CardanoStakingGoldenCall => {
    if (typeof call.params !== 'object' || call.params === null) return call;

    const {
        callId: _callId,
        chunkify: _chunkify,
        ...params
    } = call.params as Record<string, unknown>;

    return { method: call.method, params };
};

describe('cardano delegation golden payloads', () => {
    describe.each(OPERATIONS)('%s', operation => {
        it('makes the calls the legacy desktop actions made', async () => {
            const { compose, sign, signedStep, step, blockchain } = await runProduct(operation);
            const golden = mockCardanoStakingGoldenPayloads[operation];

            expect(compose).toEqual(golden.compose);
            expect(sign.map(withoutEngineParams)).toEqual(golden.sign);
            expect(sign.at(-1)?.params).toMatchObject({
                callId: MOCK_STAKING_CALL_ID,
                chunkify: MOCK_CARDANO_STAKING_GOLDEN_SETTINGS.addressDisplayType === 'chunked',
            });
            expect(signedStep).toMatchObject({
                serializedTx: golden.signedTransaction,
                details: null,
                signedPayload: {
                    txid: MOCK_CARDANO_STAKING_GOLDEN_RESPONSES.plans[operation].unsignedTx.hash,
                    fee: MOCK_CARDANO_STAKING_GOLDEN_RESPONSES.plans[operation].fee,
                },
            });
            expect(step.review).toBe('device-only');
            // Once per plan: the compose and the sign each read the chain through getInfo.
            expect(blockchain.getInfo).toHaveBeenCalledTimes(2);
        });

        it('pushes what the legacy push sent, without an identity', async () => {
            const { push } = await runProduct(operation);
            const golden = mockCardanoStakingGoldenPayloads[operation];

            expect(push).toEqual([
                {
                    method: 'pushTransaction',
                    params: {
                        tx: golden.signedTransaction,
                        coin: 'ada',
                        disableAlternativeRPC: !MOCK_CARDANO_STAKING_GOLDEN_SETTINGS.mevProtection,
                    },
                },
            ]);
        });
    });

    it('returns the placeholder of a first stake as the self transaction Blockfrost reports', async () => {
        const { broadcast } = await runProduct('stake');

        expect(broadcast).toMatchObject({
            txid: MOCK_CARDANO_STAKING_GOLDEN_RESPONSES.txid,
            pendingTransaction: {
                type: 'self',
                amount: MOCK_CARDANO_STAKING_GOLDEN_RESPONSES.plans.stake.fee,
                fee: MOCK_CARDANO_STAKING_GOLDEN_RESPONSES.plans.stake.fee,
                targets: [],
                cardanoSpecific: { subtype: 'stake_registration', deposit: '2000000' },
            },
        });
    });

    it('shows the balance a first stake keeps, less the fee and the deposit', async () => {
        const { composedStep } = await runProduct('stake');

        expect(composedStep.feeLevels).toEqual({
            normal: {
                type: 'final',
                fee: '176281',
                totalSpent: '2176281',
                feePerUnit: null,
                feeLimit: null,
                max: null,
                extras: {},
            },
        });
        expect(composedStep.outputs).toEqual([
            { address: mockCardanoStakingGoldenAccount('stake').descriptor, amount: '97823719' },
        ]);
    });
});
