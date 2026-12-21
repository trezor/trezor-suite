import {
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    mockStakingAccount,
    mockStakingFeeInfo,
    mockStakingPlan,
    mockStakingStep,
} from '@suite-common/earn-staking-common/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { Calldata } from '@trezor/network-ethereum-suite-common';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { ok } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

import {
    type ComposeEthereumEverstakePooledStepParams,
    buildEverstakeContractCall,
    composeEthereumEverstakePooledStep,
} from './compose';
import { getEverstakePoolDeployment } from './deployments';
import { createEthereumEverstakePooledProductDescriptor } from './descriptor';
import { type EthereumEverstakePooledStepPayload } from './types';
import { type EvmKitBlockchainDep } from '../../../kits/evm/types';

const deployment = getEverstakePoolDeployment(asNetworkSymbol('eth'));
const { limits } = createEthereumEverstakePooledProductDescriptor({
    networkSymbol: asNetworkSymbol('eth'),
    deployment,
});
const amount = stakingAmountSchema.parse('1000000000000000000');
const SOURCE = '111';

type EstimateFee = TrezorBlockchainApi['estimateFee'];

const createDeps = () => {
    const blockchain = {
        estimateFee: mock<EstimateFee>(() =>
            Promise.resolve(
                ok({
                    blockTime: 12,
                    minFee: 1,
                    maxFee: 100,
                    minPriorityFee: 1,
                    levels: [{ feePerUnit: '2100000000', feeLimit: '300000' }],
                }),
            ),
        ),
        getAccountInfo: mockNotExpected<TrezorBlockchainApi['getAccountInfo']>('getAccountInfo'),
        pushTransaction: mockNotExpected<TrezorBlockchainApi['pushTransaction']>('pushTransaction'),
    };

    return {
        ...createMockDeps<EvmKitBlockchainDep>({ getTrezorBlockchain: () => blockchain }),
        blockchain,
    };
};

const compose = (
    payload: EthereumEverstakePooledStepPayload,
    deps = createDeps(),
    overrides: Partial<ComposeEthereumEverstakePooledStepParams> = {},
) =>
    composeEthereumEverstakePooledStep(
        {
            account: mockStakingAccount(),
            plan: mockStakingPlan(),
            step: mockStakingStep({ id: payload.kind, kind: payload.kind, payload }),
            transactions: [],
            productInfo: null,
            customFee: null,
            feeInfo: mockStakingFeeInfo(),
            stepOptions: {},
            deployment,
            sdkSource: SOURCE,
            limits,
            ...overrides,
        },
        deps,
    );

describe('buildEverstakeContractCall', () => {
    it('stakes the amount into the pool, attributed to the SDK source', () => {
        const call = buildEverstakeContractCall({
            payload: { kind: 'stake', amount },
            deployment,
            sdkSource: SOURCE,
        });

        expect(call).toEqual({
            to: deployment.poolAddress,
            value: amount,
            data: Calldata.evm.everstake.stake.encode({ source: new BigNumber(SOURCE) }).data,
        });
    });

    it('unstakes the amount from the pool with five interchanges and no value', () => {
        const call = buildEverstakeContractCall({
            payload: { kind: 'unstake', amount },
            deployment,
            sdkSource: SOURCE,
        });

        expect(call).toMatchObject({ to: deployment.poolAddress, value: '0' });
        expect(Calldata.evm.everstake.unstake.decode(call.data)).toEqual({
            value: 1_000_000_000_000_000_000n,
            allowedInterchangeNum: 5,
            source: 111n,
        });
    });

    it('claims the withdraw request from the accounting contract with no value', () => {
        const call = buildEverstakeContractCall({
            payload: { kind: 'withdraw', amount },
            deployment,
            sdkSource: SOURCE,
        });

        expect(call).toEqual({
            to: deployment.accountingAddress,
            value: '0',
            data: Calldata.evm.everstake.claimWithdrawRequest.encode({}).data,
        });
    });
});

describe('composeEthereumEverstakePooledStep', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('composes the call through the EVM kit with the staking gas reserve', async () => {
        const deps = createDeps();

        const composed = await compose({ kind: 'stake', amount }, deps);

        expect(deps.blockchain.estimateFee).toHaveBeenCalledWith(
            expect.objectContaining({
                request: expect.objectContaining({
                    specific: expect.objectContaining({
                        to: deployment.poolAddress,
                        value: '0xde0b6b3a7640000',
                    }),
                }),
            }),
        );
        expect(composed.feeLevels.normal).toMatchObject({ type: 'final', feeLimit: '520000' });
        expect(composed.unsignedTx).toMatchObject({
            to: deployment.poolAddress,
            value: amount,
            chainId: 1,
        });
        expect(composed.outputs).toEqual([{ address: deployment.poolAddress, amount }]);
    });

    it('shows the amount of an unstake and a withdrawal in the outputs, not the value sent', async () => {
        const unstake = await compose({ kind: 'unstake', amount });
        const withdraw = await compose({ kind: 'withdraw', amount });

        expect(unstake.unsignedTx).toMatchObject({ value: '0' });
        expect(unstake.outputs).toEqual([{ address: deployment.poolAddress, amount }]);
        expect(withdraw.unsignedTx).toMatchObject({ value: '0' });
        expect(withdraw.outputs).toEqual([{ address: deployment.accountingAddress, amount }]);
    });

    it("puts on each stake level the most the balance can stake after that level's fee", async () => {
        // 1.5 ETH available; 20 gwei at 300 000 gas plus the 220 000 reserve is a 0.0104 ETH fee.
        const composed = await compose({ kind: 'stake', amount }, createDeps(), {
            account: mockStakingAccount({ availableBalance: '1500000000000000000' }),
            feeInfo: mockStakingFeeInfo({ levels: [{ label: 'normal', feePerUnit: '20' }] }),
            customFee: { feePerUnit: '10' },
        });

        expect(composed.feeLevels.normal).toMatchObject({
            type: 'final',
            fee: '10400000000000000',
            max: '1484600000000000000',
        });
        expect(composed.feeLevels.custom).toMatchObject({
            type: 'final',
            fee: '5200000000000000',
            max: '1489800000000000000',
        });
    });

    it('puts the max on a stake level the balance cannot pay, and that max composes', async () => {
        // 1.5 ETH available, so the amount bounds offer 1.495 ETH, which leaves nothing for the
        // 0.0104 ETH fee at 20 gwei: the level stays unsignable and names the amount that fits.
        const account = mockStakingAccount({ availableBalance: '1500000000000000000' });
        const feeInfo = mockStakingFeeInfo({ levels: [{ label: 'normal', feePerUnit: '20' }] });

        const boundsMax = await compose(
            { kind: 'stake', amount: stakingAmountSchema.parse('1495000000000000000') },
            createDeps(),
            { account, feeInfo },
        );

        expect(boundsMax.feeLevels.normal).toMatchObject({
            type: 'error',
            error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
            fee: '10400000000000000',
            max: '1484600000000000000',
        });

        const levelMax = await compose(
            { kind: 'stake', amount: stakingAmountSchema.parse('1484600000000000000') },
            createDeps(),
            { account, feeInfo },
        );

        expect(levelMax.feeLevels.normal).toMatchObject({
            type: 'final',
            totalSpent: '1495000000000000000',
            max: '1484600000000000000',
        });
    });

    it('puts no max on a stake level once the fee leaves less than the minimum stake', async () => {
        // 0.020 ETH available and a 0.0104 ETH fee leave 0.0096 ETH, below the 0.01 ETH minimum:
        // the minimum would fail the same way, so the level names no amount. With 0.0204 ETH the
        // minimum fits exactly, and composing it spends the whole balance.
        const feeInfo = mockStakingFeeInfo({ levels: [{ label: 'normal', feePerUnit: '20' }] });
        const tooLittle = await compose({ kind: 'stake', amount }, createDeps(), {
            account: mockStakingAccount({ availableBalance: '20000000000000000' }),
            feeInfo,
        });

        expect(tooLittle.feeLevels.normal).toEqual({
            type: 'error',
            error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
            errorMessage: {
                id: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
                values: { networkDisplaySymbol: 'ETH' },
            },
            fee: '10400000000000000',
        });

        const justEnough = mockStakingAccount({ availableBalance: '20400000000000000' });
        const atMinimum = await compose({ kind: 'stake', amount }, createDeps(), {
            account: justEnough,
            feeInfo,
        });

        expect(atMinimum.feeLevels.normal).toMatchObject({
            type: 'error',
            max: limits.minStakeAmount,
        });

        const minimum = await compose(
            { kind: 'stake', amount: limits.minStakeAmount },
            createDeps(),
            { account: justEnough, feeInfo },
        );

        expect(minimum.feeLevels.normal).toMatchObject({
            type: 'final',
            totalSpent: '20400000000000000',
            max: limits.minStakeAmount,
        });
    });

    it('puts no max on a custom level refused before it is priced', async () => {
        const composed = await compose({ kind: 'stake', amount }, createDeps(), {
            customFee: { feePerUnit: '5', maxFeePerGas: '5', maxPriorityFeePerGas: '6' },
        });

        expect(composed.feeLevels.custom).toEqual({
            type: 'error',
            error: 'CUSTOM_PRIORITY_HIGHER_THAN_MAX',
            errorMessage: { id: 'CUSTOM_PRIORITY_HIGHER_THAN_MAX' },
        });
    });

    it('leaves the max off an unstake and a withdrawal, whose amount the position fixes', async () => {
        const unstake = await compose({ kind: 'unstake', amount });
        const withdraw = await compose({ kind: 'withdraw', amount });

        expect(unstake.feeLevels.normal).toMatchObject({ type: 'final', max: null });
        expect(withdraw.feeLevels.normal).toMatchObject({ type: 'final', max: null });
    });

    it('refuses calldata that does not verify as the plan, before estimating its gas', async () => {
        const deps = createDeps();
        // An encoder that attributes the stake to another source.
        jest.spyOn(Calldata.evm.everstake.stake, 'encode').mockReturnValue(
            Calldata.evm.everstake.stake.encode({ source: new BigNumber('1') }),
        );

        await expect(compose({ kind: 'stake', amount }, deps)).rejects.toEqual(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.calldataMismatch),
        );
        expect(deps.blockchain.estimateFee).not.toHaveBeenCalled();
    });

    it('refuses a step that is not its own', async () => {
        await expect(
            composeEthereumEverstakePooledStep(
                {
                    account: mockStakingAccount(),
                    plan: mockStakingPlan(),
                    step: mockStakingStep({ payload: { kind: 'freeze' } }),
                    transactions: [],
                    productInfo: null,
                    customFee: null,
                    feeInfo: mockStakingFeeInfo(),
                    stepOptions: {},
                    deployment,
                    sdkSource: SOURCE,
                    limits,
                },
                createDeps(),
            ),
        ).rejects.toThrow();
    });
});
