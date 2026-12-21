import {
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    mockStakingAccount,
    mockStakingFeeInfo,
    mockStakingNetworkFeeLevel,
} from '@suite-common/earn-staking-common/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { err, ok } from '@trezor/type-utils';

import { composeEvmContractCall } from './compose';
import { type EvmContractCall, type EvmKitBlockchainDep } from './types';

const POOL = '0xD523794C879D9eC028960a231F866758e405bE34';
const DATA = '0x3a29dbae0000000000000000000000000000000000000000000000000000000000000001';
const ESTIMATED_GAS = '300000';
const RESERVE = 220_000;
const GAS_LIMIT = '520000';

const account = mockStakingAccount();
const stake: EvmContractCall = {
    to: POOL,
    data: DATA,
    value: stakingAmountSchema.parse('1000000000000000000'),
};

type EstimateFee = TrezorBlockchainApi['estimateFee'];

const estimateResponse = (feeLimit?: string): Awaited<ReturnType<EstimateFee>> =>
    ok({
        blockTime: 12,
        minFee: 1,
        maxFee: 100,
        minPriorityFee: 1,
        levels: [{ feePerUnit: '2100000000', ...(feeLimit === undefined ? {} : { feeLimit }) }],
    });

const estimateFailure = (): Awaited<ReturnType<EstimateFee>> =>
    err({ code: 'Failure_UnknownCode', message: 'timeout' });

const createDeps = (
    estimateFee: EstimateFee = () => Promise.resolve(estimateResponse(ESTIMATED_GAS)),
) => {
    const blockchain = {
        estimateFee: mock<EstimateFee>(estimateFee),
        getAccountInfo: mockNotExpected<TrezorBlockchainApi['getAccountInfo']>('getAccountInfo'),
        pushTransaction: mockNotExpected<TrezorBlockchainApi['pushTransaction']>('pushTransaction'),
    };

    return {
        ...createMockDeps<EvmKitBlockchainDep>({ getTrezorBlockchain: () => blockchain }),
        blockchain,
    };
};

const compose = (
    deps = createDeps(),
    overrides: Partial<Parameters<typeof composeEvmContractCall>[0]> = {},
) =>
    composeEvmContractCall(
        {
            account,
            call: stake,
            feeInfo: mockStakingFeeInfo(),
            customFee: null,
            gasLimitReserve: RESERVE,
            ...overrides,
        },
        deps,
    );

describe('composeEvmContractCall', () => {
    it('estimates the gas on the calldata with the account identity', async () => {
        const deps = createDeps();

        await compose(deps);

        expect(deps.blockchain.estimateFee).toHaveBeenCalledWith({
            coin: 'eth',
            identity: account.deviceState,
            request: {
                blocks: [2],
                specific: {
                    from: account.descriptor,
                    to: POOL,
                    value: '0xde0b6b3a7640000',
                    data: DATA,
                },
            },
        });
    });

    it('prices every network level on the estimated gas plus the reserve', async () => {
        const composed = await compose();

        // 2.1 gwei at 520 000 gas.
        expect(composed.feeLevels.normal).toEqual({
            type: 'final',
            fee: '1092000000000000',
            totalSpent: '1001092000000000000',
            feePerUnit: '2.1',
            feeLimit: GAS_LIMIT,
            max: null,
            extras: {
                estimatedFeeLimit: GAS_LIMIT,
                maxFeePerGas: '2.1',
                maxPriorityFeePerGas: '1',
            },
        });
        expect(composed.feeLevels.low).toMatchObject({ fee: '520000000000000' });
        expect(composed.feeLevels.high).toMatchObject({ fee: '1560000000000000' });
        expect(composed.feeLevels.custom).toBeUndefined();
        expect(composed.outputs).toEqual([{ address: POOL, amount: stake.value }]);
        expect(composed.unsignedTx).toEqual({
            to: POOL,
            data: DATA,
            value: stake.value,
            chainId: 1,
        });
        expect(composed.validityMs).toBeNull();
    });

    it('prices a level by its gas price before EIP-1559', async () => {
        const composed = await compose(createDeps(), {
            feeInfo: mockStakingFeeInfo({
                levels: [{ label: 'normal', feePerUnit: '20' }],
            }),
        });

        expect(composed.feeLevels.normal).toMatchObject({
            fee: '10400000000000000',
            extras: { estimatedFeeLimit: GAS_LIMIT },
        });
    });

    it('adds the custom level at its own gas limit, or the estimated one without', async () => {
        const withLimit = await compose(createDeps(), {
            customFee: {
                feePerUnit: '5',
                feeLimit: '600000',
                maxFeePerGas: '5',
                maxPriorityFeePerGas: '2',
            },
        });
        const withoutLimit = await compose(createDeps(), { customFee: { feePerUnit: '5' } });

        expect(withLimit.feeLevels.custom).toEqual({
            type: 'final',
            fee: '3000000000000000',
            totalSpent: '1003000000000000000',
            feePerUnit: '5',
            feeLimit: '600000',
            max: null,
            extras: { estimatedFeeLimit: GAS_LIMIT, maxFeePerGas: '5', maxPriorityFeePerGas: '2' },
        });
        expect(withoutLimit.feeLevels.custom).toMatchObject({
            fee: '2600000000000000',
            feeLimit: GAS_LIMIT,
        });
    });

    it('marks a level the available balance cannot pay, keeping the fee it would cost', async () => {
        const composed = await compose(createDeps(), {
            account: mockStakingAccount({ availableBalance: '1001000000000000000' }),
        });

        expect(composed.feeLevels.low).toMatchObject({ type: 'final' });
        // 2.1 gwei at 520 000 gas, which the product sizes its Max from.
        expect(composed.feeLevels.normal).toEqual({
            type: 'error',
            error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
            errorMessage: {
                id: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
                values: { networkDisplaySymbol: 'ETH' },
            },
            fee: '1092000000000000',
        });
    });

    it.each([
        {
            name: 'a rate with more than nine gwei decimals',
            customFee: { feePerUnit: '1.0000000001' },
            error: { id: 'AMOUNT_IS_NOT_IN_RANGE_DECIMALS', values: { decimals: '9' } },
        },
        {
            name: 'a priority fee with more than nine gwei decimals',
            customFee: { feePerUnit: '5', maxFeePerGas: '5', maxPriorityFeePerGas: '0.0000000001' },
            error: { id: 'AMOUNT_IS_NOT_IN_RANGE_DECIMALS', values: { decimals: '9' } },
        },
        {
            name: 'a priority fee above the max fee',
            customFee: { feePerUnit: '5', maxFeePerGas: '5', maxPriorityFeePerGas: '6' },
            error: { id: 'CUSTOM_PRIORITY_HIGHER_THAN_MAX' },
        },
        {
            name: 'a gas limit below the recommended one',
            customFee: { feePerUnit: '5', feeLimit: '519999' },
            error: { id: 'CUSTOM_FEE_LIMIT_BELOW_RECOMMENDED' },
        },
        {
            name: 'a zero gas limit',
            customFee: { feePerUnit: '5', feeLimit: '0' },
            error: { id: 'CUSTOM_FEE_LIMIT_BELOW_RECOMMENDED' },
        },
    ])('refuses the custom level alone for $name', async ({ customFee, error }) => {
        const composed = await compose(createDeps(), { customFee });

        expect(composed.feeLevels.custom).toEqual({
            type: 'error',
            error: error.id,
            errorMessage: error,
        });
        expect(composed.feeLevels.normal).toMatchObject({ type: 'final' });
    });

    it('fails the compose when the backend estimates no gas', async () => {
        await expect(compose(createDeps(() => Promise.resolve(estimateFailure())))).rejects.toEqual(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.feeEstimateFailed),
        );
        await expect(
            compose(createDeps(() => Promise.resolve(estimateResponse()))),
        ).rejects.toEqual(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.feeEstimateFailed));
    });

    it.each(['abc', '-5', '1.5', ''])(
        'fails the compose when the backend estimate %p is not a gas amount',
        async estimatedGas => {
            await expect(
                compose(createDeps(() => Promise.resolve(estimateResponse(estimatedGas)))),
            ).rejects.toEqual(
                new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.feeEstimateFailed),
            );
        },
    );

    it.each([
        { name: 'no network fee levels', customFee: null },
        { name: 'only a custom fee', customFee: { feePerUnit: '5' } },
    ])(
        'fails the compose, before asking the backend, with $name to price the normal level',
        async ({ customFee }) => {
            const deps = createDeps();

            await expect(
                compose(deps, {
                    feeInfo: mockStakingFeeInfo({
                        levels: [mockStakingNetworkFeeLevel({ label: 'low' })],
                    }),
                    customFee,
                }),
            ).rejects.toEqual(
                new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.networkFeeLevelsUnavailable),
            );
            expect(deps.blockchain.estimateFee).not.toHaveBeenCalled();
        },
    );

    it('refuses a network the kit does not serve before asking the backend', async () => {
        const deps = createDeps();

        await expect(
            compose(deps, { account: mockStakingAccount({ symbol: asNetworkSymbol('sol') }) }),
        ).rejects.toEqual(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.unsupportedNetwork));
        expect(deps.blockchain.estimateFee).not.toHaveBeenCalled();
    });
});
