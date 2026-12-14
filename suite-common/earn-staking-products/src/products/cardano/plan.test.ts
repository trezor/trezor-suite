import {
    type PlanOperationParams,
    STAKING_OPERATION_ERROR_CODES,
    StakingAdapterError,
    assertStakingPlan,
} from '@suite-common/earn-staking-common';
import { mockStakingProductInfo } from '@suite-common/earn-staking-common/mocks';
import {
    type CardanoStakingScenario,
    MOCK_CARDANO_EVERSTAKE_OTHER_POOL,
    MOCK_CARDANO_EVERSTAKE_POOL,
    mockCardanoStakingAccount,
} from '@suite-common/wallet-types/mocks';
import { CARDANO_ALWAYS_ABSTAIN_DREP_ID } from '@trezor/network-cardano-suite-common';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { CARDANO_EVERSTAKE_DEFAULT_POOL_ID } from './constants';
import { createCardanoEverstakeNativeProductDescriptor } from './everstake-native/descriptor';
import { CARDANO_EVERSTAKE_NATIVE_MESSAGE_SYSTEM_FEATURES } from './messageSystemFeatures';
import { type CardanoDelegationPools, planCardanoOperation } from './plan';
import { CARDANO_PRODUCT_ERROR_CODES } from './types';
import { everstakeProvider } from '../../providers/everstake';

const descriptor = createCardanoEverstakeNativeProductDescriptor({
    networkSymbol: asNetworkSymbol('ada'),
    provider: everstakeProvider,
    messageSystemFeatures: CARDANO_EVERSTAKE_NATIVE_MESSAGE_SYSTEM_FEATURES,
});

const delegationPools: CardanoDelegationPools = {
    poolIds: everstakeProvider.identities[asNetworkSymbol('ada')] ?? [],
    defaultPoolId: CARDANO_EVERSTAKE_DEFAULT_POOL_ID,
};

const everstakeTarget = (address: string, saturation: number) => ({
    address,
    providerId: everstakeProvider.id,
    rate: 2.4,
    saturation,
});

const productInfo = mockStakingProductInfo({
    targets: [
        everstakeTarget(MOCK_CARDANO_EVERSTAKE_POOL, 80),
        everstakeTarget(MOCK_CARDANO_EVERSTAKE_OTHER_POOL, 40),
    ],
});

const plan = (scenario: CardanoStakingScenario, overrides: Partial<PlanOperationParams>) =>
    planCardanoOperation({
        descriptor,
        delegationPools,
        account: mockCardanoStakingAccount(scenario),
        position: null,
        productInfo,
        operation: 'stake',
        amount: null,
        options: {},
        ...overrides,
    });

describe('planCardanoOperation', () => {
    it('registers a new stake key and delegates it to the least saturated pool, voting abstain', async () => {
        const planned = await plan('notDelegated', {});

        assertStakingPlan(planned);
        expect(planned).toEqual({
            productId: descriptor.id,
            operation: 'stake',
            amount: null,
            options: {},
            targets: [{ address: MOCK_CARDANO_EVERSTAKE_OTHER_POOL, providerId: 'everstake' }],
            steps: [
                {
                    id: 'delegate',
                    kind: 'delegate',
                    awaitConfirmation: false,
                    review: 'device-only',
                    payload: {
                        kind: 'delegate',
                        register: true,
                        poolId: MOCK_CARDANO_EVERSTAKE_OTHER_POOL,
                        drepId: CARDANO_ALWAYS_ABSTAIN_DREP_ID,
                    },
                },
            ],
        });
    });

    it('moves a registered key from an outside pool without registering it again', async () => {
        await expect(plan('externalPool', {})).resolves.toMatchObject({
            steps: [{ payload: { register: false, poolId: MOCK_CARDANO_EVERSTAKE_OTHER_POOL } }],
        });
    });

    it('keeps a key on the pool of the product it is already on', async () => {
        await expect(plan('everstake', {})).resolves.toMatchObject({
            targets: [{ address: MOCK_CARDANO_EVERSTAKE_POOL }],
            steps: [{ payload: { register: false, poolId: MOCK_CARDANO_EVERSTAKE_POOL } }],
        });
    });

    it('delegates to the default pool while no product info is cached', async () => {
        await expect(plan('notDelegated', { productInfo: null })).resolves.toMatchObject({
            targets: [{ address: CARDANO_EVERSTAKE_DEFAULT_POOL_ID }],
        });
    });

    it('refuses a stake on a product without pools of its own', async () => {
        await expect(
            planCardanoOperation({
                descriptor,
                delegationPools: null,
                account: mockCardanoStakingAccount('fiveBinaries'),
                position: null,
                productInfo,
                operation: 'stake',
                amount: null,
                options: {},
            }),
        ).rejects.toThrow(new StakingAdapterError(STAKING_OPERATION_ERROR_CODES.notSupported));
    });

    it('deregisters a stake key as one device-only step', async () => {
        await expect(plan('everstake', { operation: 'unstake' })).resolves.toMatchObject({
            operation: 'unstake',
            targets: [],
            steps: [
                {
                    id: 'deregister',
                    kind: 'deregister',
                    review: 'device-only',
                    payload: { kind: 'deregister' },
                },
            ],
        });
    });

    it('withdraws the rewards as one device-only step', async () => {
        await expect(plan('everstake', { operation: 'claim' })).resolves.toMatchObject({
            operation: 'claim',
            targets: [],
            steps: [
                { id: 'claim', kind: 'claim', review: 'device-only', payload: { kind: 'claim' } },
            ],
        });
    });

    it.each(['unstake', 'claim'] as const)(
        'refuses a %s on a key that is not registered',
        async operation => {
            await expect(plan('notDelegated', { operation })).rejects.toThrow(
                new StakingAdapterError(CARDANO_PRODUCT_ERROR_CODES.stakeKeyNotRegistered),
            );
        },
    );

    it.each(['unstake', 'claim'] as const)(
        'refuses a %s that would withdraw rewards without a DRep',
        async operation => {
            await expect(plan('everstakeMissingDrep', { operation })).rejects.toThrow(
                new StakingAdapterError(CARDANO_PRODUCT_ERROR_CODES.missingDrep),
            );
        },
    );

    it('deregisters a key without rewards whatever its DRep', async () => {
        await expect(plan('everstakeNoRewards', { operation: 'unstake' })).resolves.toMatchObject({
            steps: [{ id: 'deregister' }],
        });
    });

    it('refuses a claim without rewards', async () => {
        await expect(plan('everstakeNoRewards', { operation: 'claim' })).rejects.toThrow(
            new StakingAdapterError(CARDANO_PRODUCT_ERROR_CODES.nothingToClaim),
        );
    });

    it.each(['vote', 'withdraw', 'redelegate'] as const)('refuses a %s', async operation => {
        await expect(plan('everstake', { operation })).rejects.toThrow(
            new StakingAdapterError(STAKING_OPERATION_ERROR_CODES.notSupported),
        );
    });
});
