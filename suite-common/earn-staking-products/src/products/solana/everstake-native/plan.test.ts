import {
    type PlanOperationParams,
    STAKING_OPERATION_ERROR_CODES,
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    assertStakingPlan,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import { mockStakingAccount, mockStakingPosition } from '@suite-common/earn-staking-common/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { createSolanaEverstakeNativeProductDescriptor } from './descriptor';
import { planSolanaEverstakeNativeOperation } from './plan';
import { everstakeProvider } from '../../../providers/everstake';

const VALIDATOR = '9QU2QSxhb24FUX3Tu2FpczXjpK3VYrvRudywSZaM29mF';

const descriptor = createSolanaEverstakeNativeProductDescriptor({
    networkSymbol: asNetworkSymbol('sol'),
    provider: everstakeProvider,
    messageSystemFeatures: {},
});
const amount = stakingAmountSchema.parse('1000000000');
const position = mockStakingPosition({
    productId: descriptor.id,
    balances: {
        staked: stakingAmountSchema.parse('5000000000'),
        pending: stakingAmountSchema.parse('0'),
        unstaking: stakingAmountSchema.parse('0'),
        withdrawable: stakingAmountSchema.parse('1500000000'),
        rewards: stakingAmountSchema.parse('0'),
    },
    operations: ['stake', 'unstake', 'withdraw'],
    details: {
        kind: 'solana-stake-accounts',
        epoch: 800,
        stakeAccounts: [
            {
                status: 'active',
                stake: stakingAmountSchema.parse('5000000000'),
                rentExemptReserve: stakingAmountSchema.parse('2282880'),
                activationEpoch: 790,
            },
        ],
    },
});

const plan = (overrides: Partial<PlanOperationParams>) =>
    planSolanaEverstakeNativeOperation({
        descriptor,
        voteAccount: VALIDATOR,
        account: mockStakingAccount({ symbol: asNetworkSymbol('sol') }),
        position,
        productInfo: null,
        operation: 'stake',
        amount,
        options: {},
        ...overrides,
    });

describe('planSolanaEverstakeNativeOperation', () => {
    it('plans a stake as one step delegated to the validator', async () => {
        const planned = await plan({ operation: 'stake' });

        assertStakingPlan(planned);
        expect(planned).toEqual({
            productId: descriptor.id,
            operation: 'stake',
            amount,
            options: {},
            targets: [{ address: VALIDATOR, providerId: 'everstake' }],
            steps: [
                {
                    id: 'stake',
                    kind: 'stake',
                    awaitConfirmation: false,
                    review: 'app-and-device',
                    payload: { kind: 'stake', amount },
                },
            ],
        });
    });

    it('plans an unstake as one step from the validator', async () => {
        const planned = await plan({ operation: 'unstake' });

        assertStakingPlan(planned);
        expect(planned).toMatchObject({
            operation: 'unstake',
            targets: [{ address: VALIDATOR, providerId: 'everstake' }],
            steps: [
                {
                    id: 'unstake',
                    kind: 'unstake',
                    review: 'device-only',
                    payload: { kind: 'unstake', amount },
                },
            ],
        });
    });

    it('reviews an unstake of whole stake accounts in the app as well', async () => {
        const planned = await plan({
            operation: 'unstake',
            amount: stakingAmountSchema.parse('5000000000'),
        });

        expect(planned.steps[0]?.review).toBe('app-and-device');
    });

    it('reviews an unstake in the app when the position lists no stake account', async () => {
        const planned = await plan({
            operation: 'unstake',
            position: { ...position, details: null },
        });

        expect(planned.steps[0]?.review).toBe('app-and-device');
    });

    it('refuses an unstake whose split leaves less than the minimum delegation', async () => {
        // The position's 5 SOL account: half a SOL cannot be split off it.
        await expect(
            plan({ operation: 'unstake', amount: stakingAmountSchema.parse('500000000') }),
        ).rejects.toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.unstakeSplitInvalid));
    });

    it('plans a withdrawal of what the position can withdraw', async () => {
        const planned = await plan({ operation: 'withdraw', amount: null });

        assertStakingPlan(planned);
        expect(planned).toMatchObject({
            operation: 'withdraw',
            amount: null,
            targets: [],
            steps: [
                {
                    id: 'withdraw',
                    kind: 'withdraw',
                    payload: { kind: 'withdraw', amount: '1500000000' },
                },
            ],
        });
    });

    it.each(['stake', 'unstake'] as const)('refuses a %s without an amount', async operation => {
        await expect(plan({ operation, amount: null })).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.amountRequired),
        );
        await expect(plan({ operation, amount: stakingAmountSchema.parse('0') })).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.amountRequired),
        );
    });

    it('refuses a stake below the minimum delegation', async () => {
        await expect(
            plan({ operation: 'stake', amount: stakingAmountSchema.parse('999999999') }),
        ).rejects.toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.amountBelowMinimum));
    });

    it.each([
        { name: 'no position', position: null },
        {
            name: 'a position that offers no withdrawal',
            position: mockStakingPosition({ ...position, operations: ['stake', 'unstake'] }),
        },
        {
            name: 'nothing withdrawable',
            position: mockStakingPosition({
                ...position,
                balances: { ...position.balances, withdrawable: stakingAmountSchema.parse('0') },
            }),
        },
    ])('refuses a withdrawal with $name', async ({ position: withdrawPosition }) => {
        await expect(
            plan({ operation: 'withdraw', amount: null, position: withdrawPosition }),
        ).rejects.toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.nothingToWithdraw));
    });

    it('refuses an unstake above the stake of the position, as the form would', async () => {
        const unstakeAboveStaked = new StakingAdapterError(
            STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked,
        );

        await expect(
            plan({ operation: 'unstake', amount: position.balances.staked }),
        ).resolves.toMatchObject({ amount: position.balances.staked });
        await expect(
            plan({ operation: 'unstake', amount: stakingAmountSchema.parse('5000000001') }),
        ).rejects.toEqual(unstakeAboveStaked);
        await expect(plan({ operation: 'unstake', position: null })).rejects.toEqual(
            unstakeAboveStaked,
        );
    });

    it.each(['claim', 'vote', 'redelegate'] as const)(
        'refuses %s, which the product does not offer',
        async operation => {
            await expect(plan({ operation })).rejects.toThrow(
                new StakingAdapterError(STAKING_OPERATION_ERROR_CODES.notSupported),
            );
        },
    );
});
