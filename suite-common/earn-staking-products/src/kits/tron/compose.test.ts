import {
    STAKING_PRODUCT_ERROR_CODES,
    type StakingAccount,
    StakingAdapterError,
    type StakingStepOutput,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import { mockStakingAccount } from '@suite-common/earn-staking-common/mocks';
import type { TrezorConnectCoreMethods } from '@trezor/connect-common';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { TRON_TX_VALIDITY_MS } from '@trezor/network-tron/constants';
import {
    buildFreezeBalanceV2Contract,
    buildUnfreezeBalanceV2Contract,
} from '@trezor/network-tron-suite-common';
import { err, ok } from '@trezor/type-utils';

import { composeTronContract } from './compose';
import type { TronKitConnectDep } from './types';

type TronComposeTransaction = TrezorConnectCoreMethods['tronComposeTransaction'];

const DESCRIPTOR = 'TWcuc2Mg9Hu3iLTfhCF1AMZdfyDVrEKg9k';
const OWNER_HEX = '41e283ccc086558e9b226ae19e58455ea455303cb3';
const BANDWIDTH = 282;

const tronResources = {
    availableStakedBandwidth: 0,
    totalStakedBandwidth: 0,
    availableFreeBandwidth: 600,
    totalFreeBandwidth: 600,
    availableEnergy: 13_000,
    totalEnergy: 13_000,
    totalEnergyLimit: 180_000_000_000,
    totalEnergyWeight: 14_000_000_000,
    totalBandwidthLimit: 43_200_000_000,
    totalBandwidthWeight: 26_000_000_000,
};

const account = mockStakingAccount({
    symbol: asNetworkSymbol('trx'),
    descriptor: DESCRIPTOR,
    path: "m/44'/195'/0'/0/0",
    balance: '500000000',
    availableBalance: '500000000',
    misc: { tronResources },
});

const withResources = (
    resources: Partial<typeof tronResources> | undefined,
    overrides: Partial<StakingAccount> = {},
): StakingAccount => ({
    ...account,
    ...overrides,
    misc: resources === undefined ? {} : { tronResources: { ...tronResources, ...resources } },
});

const STAKE_AMOUNT = stakingAmountSchema.parse('100000000');

const freezeContract = buildFreezeBalanceV2Contract({
    ownerHex: OWNER_HEX,
    balance: 100_000_000,
    resourceType: 'bandwidth',
});

const outputs: StakingStepOutput[] = [{ address: DESCRIPTOR, amount: STAKE_AMOUNT }];

const composedTransaction = {
    rawDataHex: '0a02',
    ref_block_bytes: '0000',
    ref_block_hash: '0000000000000000',
    expiration: 1_800_003_600_000,
    timestamp: 1_800_000_000_000,
    bandwidth: BANDWIDTH,
};

const createDeps = (
    tronComposeTransaction: TronComposeTransaction = () => Promise.resolve(ok(composedTransaction)),
) => {
    const composeTransaction = mock<TronComposeTransaction>(tronComposeTransaction);
    const connect = {
        tronComposeTransaction: composeTransaction,
        tronSignTransaction:
            mockNotExpected<TrezorConnectCoreMethods['tronSignTransaction']>('tronSignTransaction'),
    };

    return {
        ...createMockDeps<TronKitConnectDep>({ getTrezorConnect: () => connect }),
        composeTransaction,
    };
};

const compose = (
    deps = createDeps(),
    overrides: Partial<Parameters<typeof composeTronContract>[0]> = {},
) =>
    composeTronContract(
        {
            account,
            contract: freezeContract,
            outputs,
            spentFromBalance: STAKE_AMOUNT,
            ...overrides,
        },
        deps,
    );

describe('composeTronContract', () => {
    it('prices the bandwidth of the contract on the dummy block, as the legacy composes did', async () => {
        const deps = createDeps();

        await expect(compose(deps)).resolves.toEqual({
            feeLevels: {
                normal: {
                    type: 'final',
                    fee: '0',
                    totalSpent: STAKE_AMOUNT,
                    feePerUnit: '1000',
                    feeLimit: null,
                    max: null,
                    extras: { bytes: BANDWIDTH },
                },
            },
            outputs,
            unsignedTx: { contract: freezeContract, bandwidth: BANDWIDTH },
            validityMs: TRON_TX_VALIDITY_MS,
        });
        expect(deps.composeTransaction).toHaveBeenCalledWith({
            contract: freezeContract,
            blockHash: '0'.repeat(64),
            blockHeight: 0,
        });
    });

    it('charges the per-byte price once the account has no bandwidth to cover the bytes', async () => {
        const composed = await compose(createDeps(), {
            account: withResources({ availableFreeBandwidth: 100 }),
        });

        expect(composed.feeLevels.normal).toMatchObject({
            type: 'final',
            fee: '282000',
            totalSpent: '100282000',
        });
    });

    it('covers the bytes with the staked bandwidth as well', async () => {
        const composed = await compose(createDeps(), {
            account: withResources({ availableFreeBandwidth: 0, availableStakedBandwidth: 300 }),
        });

        expect(composed.feeLevels.normal).toMatchObject({ type: 'final', fee: '0' });
    });

    it('prices an account the backend reported no resources for as one without any', async () => {
        const composed = await compose(createDeps(), { account: withResources(undefined) });

        expect(composed.feeLevels.normal).toMatchObject({ type: 'final', fee: '282000' });
    });

    it('counts only the fee against the balance for a contract that moves nothing out of it', async () => {
        const unfreezeContract = buildUnfreezeBalanceV2Contract({
            ownerHex: OWNER_HEX,
            balance: 500_000_000,
            resourceType: 'energy',
        });

        const composed = await compose(createDeps(), {
            contract: unfreezeContract,
            spentFromBalance: stakingAmountSchema.parse('0'),
            account: withResources({ availableFreeBandwidth: 0 }, { availableBalance: '282000' }),
        });

        expect(composed.feeLevels.normal).toMatchObject({
            type: 'final',
            fee: '282000',
            totalSpent: '282000',
        });
        expect(composed.unsignedTx).toEqual({ contract: unfreezeContract, bandwidth: BANDWIDTH });
    });

    it('turns a balance that cannot pay the fee and the frozen amount into the error level the forms show', async () => {
        await expect(
            compose(createDeps(), {
                account: withResources(
                    { availableFreeBandwidth: 0 },
                    { availableBalance: '100281999' },
                ),
            }),
        ).resolves.toEqual({
            feeLevels: {
                normal: {
                    type: 'error',
                    error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
                    errorMessage: {
                        id: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
                        values: { networkDisplaySymbol: 'TRX' },
                    },
                    fee: '282000',
                },
            },
            outputs,
            unsignedTx: null,
            validityMs: null,
        });
    });

    it('accepts a balance that pays the fee and the frozen amount exactly', async () => {
        const composed = await compose(createDeps(), {
            account: withResources(
                { availableFreeBandwidth: 0 },
                { availableBalance: '100282000' },
            ),
        });

        expect(composed.feeLevels.normal).toMatchObject({ type: 'final', fee: '282000' });
    });

    it('fails a compose Connect refuses under the kit code, never its message', async () => {
        const deps = createDeps(() =>
            Promise.resolve(
                err({ code: 'Failure_UnknownCode', message: `Invalid address ${DESCRIPTOR}` }),
            ),
        );

        await expect(compose(deps)).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.composeFailed),
        );
    });

    it.each([-1, 1.5, Number.NaN, '282' as never])(
        'fails on a bandwidth that is no byte count (%p)',
        async bandwidth => {
            const deps = createDeps(() =>
                Promise.resolve(ok({ ...composedTransaction, bandwidth })),
            );

            await expect(compose(deps)).rejects.toThrow(
                new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.feeEstimateFailed),
            );
        },
    );

    it('refuses to name the symbol of a network that is not Tron', async () => {
        await expect(
            compose(createDeps(), {
                account: withResources(
                    { availableFreeBandwidth: 0 },
                    { symbol: asNetworkSymbol('eth'), availableBalance: '0' },
                ),
            }),
        ).rejects.toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.unsupportedNetwork));
    });
});
