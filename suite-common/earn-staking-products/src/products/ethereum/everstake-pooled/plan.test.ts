import {
    type PlanOperationParams,
    STAKING_OPERATION_ERROR_CODES,
    StakingAdapterError,
    assertStakingPlan,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import { mockStakingAccount, mockStakingPosition } from '@suite-common/earn-staking-common/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getEverstakePoolDeployment } from './deployments';
import { createEthereumEverstakePooledProductDescriptor } from './descriptor';
import { planEthereumEverstakePooledOperation } from './plan';
import { ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES } from './types';

const deployment = getEverstakePoolDeployment(asNetworkSymbol('eth'));
const { id: productId } = createEthereumEverstakePooledProductDescriptor({
    networkSymbol: asNetworkSymbol('eth'),
    deployment,
});
const amount = stakingAmountSchema.parse('1000000000000000000');
const position = mockStakingPosition({
    productId,
    balances: {
        staked: stakingAmountSchema.parse('2000000000000000000'),
        pending: stakingAmountSchema.parse('0'),
        unstaking: stakingAmountSchema.parse('0'),
        withdrawable: stakingAmountSchema.parse('500000000000000000'),
        rewards: stakingAmountSchema.parse('0'),
    },
    operations: ['stake', 'unstake', 'withdraw'],
});

const plan = (overrides: Partial<PlanOperationParams>) =>
    planEthereumEverstakePooledOperation({
        productId,
        deployment,
        account: mockStakingAccount(),
        position,
        productInfo: null,
        operation: 'stake',
        amount,
        options: {},
        ...overrides,
    });

describe('planEthereumEverstakePooledOperation', () => {
    it('plans a stake as one step to the pool', async () => {
        const planned = await plan({ operation: 'stake' });

        assertStakingPlan(planned);
        expect(planned).toEqual({
            productId,
            operation: 'stake',
            amount,
            options: {},
            targets: [{ address: deployment.poolAddress, providerId: 'everstake' }],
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

    it('plans an unstake as one step to the pool', async () => {
        const planned = await plan({ operation: 'unstake' });

        assertStakingPlan(planned);
        expect(planned).toMatchObject({
            targets: [{ address: deployment.poolAddress }],
            steps: [{ id: 'unstake', kind: 'unstake', payload: { kind: 'unstake', amount } }],
        });
    });

    it('plans a withdrawal of the claimable amount of the position, delegating to nothing', async () => {
        const planned = await plan({ operation: 'withdraw', amount: null });

        assertStakingPlan(planned);
        expect(planned).toMatchObject({
            amount: null,
            targets: [],
            steps: [
                {
                    id: 'withdraw',
                    kind: 'withdraw',
                    payload: { kind: 'withdraw', amount: '500000000000000000' },
                },
            ],
        });
    });

    it('refuses a stake or an unstake without a positive amount', async () => {
        const amountRequired = new StakingAdapterError(
            ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES.amountRequired,
        );

        await expect(plan({ operation: 'stake', amount: null })).rejects.toEqual(amountRequired);
        await expect(
            plan({ operation: 'unstake', amount: stakingAmountSchema.parse('0') }),
        ).rejects.toEqual(amountRequired);
    });

    it('refuses an unstake above the stake of the position, as the form would', async () => {
        const unstakeAboveStaked = new StakingAdapterError(
            ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES.unstakeAboveStaked,
        );

        await expect(
            plan({ operation: 'unstake', amount: position.balances.staked }),
        ).resolves.toMatchObject({ amount: position.balances.staked });
        await expect(
            plan({
                operation: 'unstake',
                amount: stakingAmountSchema.parse('2000000000000000001'),
            }),
        ).rejects.toEqual(unstakeAboveStaked);
        await expect(plan({ operation: 'unstake', position: null })).rejects.toEqual(
            unstakeAboveStaked,
        );
    });

    it("refuses a stake below the deployment's minimum", async () => {
        await expect(
            plan({ operation: 'stake', amount: stakingAmountSchema.parse('9999999999999999') }),
        ).rejects.toEqual(
            new StakingAdapterError(ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES.amountBelowMinimum),
        );
    });

    it('refuses a withdrawal with nothing claimable', async () => {
        const nothingToWithdraw = new StakingAdapterError(
            ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES.nothingToWithdraw,
        );

        await expect(plan({ operation: 'withdraw', position: null })).rejects.toEqual(
            nothingToWithdraw,
        );
        await expect(
            plan({ operation: 'withdraw', position: mockStakingPosition({ productId }) }),
        ).rejects.toEqual(nothingToWithdraw);
    });

    it.each(['claim', 'vote', 'redelegate'] as const)('does not offer %s', async operation => {
        await expect(plan({ operation })).rejects.toEqual(
            new StakingAdapterError(STAKING_OPERATION_ERROR_CODES.notSupported),
        );
    });
});
