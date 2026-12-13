import { StakingAdapterError, stakingAmountSchema } from '@suite-common/earn-staking-common';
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

import { buildEverstakeContractCall, composeEthereumEverstakePooledStep } from './compose';
import { getEverstakePoolDeployment } from './deployments';
import {
    ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES,
    type EthereumEverstakePooledStepPayload,
} from './types';
import { type EvmKitBlockchainDep } from '../../../kits/evm/types';

const deployment = getEverstakePoolDeployment(asNetworkSymbol('eth'));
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

const compose = (payload: EthereumEverstakePooledStepPayload, deps = createDeps()) =>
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

    it('refuses calldata that does not verify as the plan, before estimating its gas', async () => {
        const deps = createDeps();
        // An encoder that attributes the stake to another source.
        jest.spyOn(Calldata.evm.everstake.stake, 'encode').mockReturnValue(
            Calldata.evm.everstake.stake.encode({ source: new BigNumber('1') }),
        );

        await expect(compose({ kind: 'stake', amount }, deps)).rejects.toEqual(
            new StakingAdapterError(ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES.calldataMismatch),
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
                },
                createDeps(),
            ),
        ).rejects.toThrow();
    });
});
