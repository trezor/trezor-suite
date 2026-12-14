import {
    type PlanOperationParams,
    STAKING_OPERATION_ERROR_CODES,
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    assertStakingPlan,
    stakingAmountSchema,
    toCardanoDrepOptions,
} from '@suite-common/earn-staking-common';
import {
    mockStakingPosition,
    mockStakingProductInfo,
} from '@suite-common/earn-staking-common/mocks';
import {
    type CardanoStakingScenario,
    MOCK_CARDANO_EVERSTAKE_DREP_ID,
    MOCK_CARDANO_EVERSTAKE_OTHER_POOL,
    MOCK_CARDANO_EVERSTAKE_POOL,
    mockCardanoStakingAccount,
} from '@suite-common/wallet-types/mocks';
import {
    CARDANO_ALWAYS_ABSTAIN_DREP_ID,
    CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID,
} from '@trezor/network-cardano-suite-common';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { CARDANO_EVERSTAKE_DEFAULT_POOL_ID } from './constants';
import { createCardanoEverstakeNativeProductDescriptor } from './everstake-native/descriptor';
import { CARDANO_EVERSTAKE_NATIVE_MESSAGE_SYSTEM_FEATURES } from './messageSystemFeatures';
import { type CardanoDelegationPools, planCardanoOperation } from './plan';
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

const ABSTAIN_OPTIONS = toCardanoDrepOptions({
    kind: 'drep',
    drepId: CARDANO_ALWAYS_ABSTAIN_DREP_ID,
});
// The legacy CIP-105 spelling of Everstake's DRep, which names a key and a script DRep alike.
const EVERSTAKE_DREP_CIP105 = 'drep1ectemlv45xsnvenfgkhwsxncfvxev4qllj7x5w6vlfc7kmd9zcs';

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
        const planned = await plan('notDelegated', { options: ABSTAIN_OPTIONS });

        assertStakingPlan(planned);
        expect(planned).toEqual({
            productId: descriptor.id,
            operation: 'stake',
            amount: '1000000000',
            options: ABSTAIN_OPTIONS,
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
        await expect(plan('externalPool', { options: ABSTAIN_OPTIONS })).resolves.toMatchObject({
            steps: [{ payload: { register: false, poolId: MOCK_CARDANO_EVERSTAKE_OTHER_POOL } }],
        });
    });

    it('keeps a key on the pool of the product it is already on', async () => {
        await expect(plan('everstake', { options: ABSTAIN_OPTIONS })).resolves.toMatchObject({
            targets: [{ address: MOCK_CARDANO_EVERSTAKE_POOL }],
            steps: [{ payload: { register: false, poolId: MOCK_CARDANO_EVERSTAKE_POOL } }],
        });
    });

    it('delegates to the default pool while no product info is cached', async () => {
        await expect(
            plan('notDelegated', { productInfo: null, options: ABSTAIN_OPTIONS }),
        ).resolves.toMatchObject({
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

    it('votes for the DRep the form chose when delegating', async () => {
        await expect(
            plan('notDelegated', { options: { drep: CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID } }),
        ).resolves.toMatchObject({
            options: { drep: CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID },
            steps: [{ payload: { drepId: CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID } }],
        });
    });

    it('keeps the vote of a key that has one when the form keeps the current one', async () => {
        await expect(plan('fiveBinaries', { options: { drep: 'current' } })).resolves.toMatchObject(
            {
                steps: [{ payload: { register: false, drepId: null } }],
            },
        );
    });

    it('votes abstain when the form keeps a vote the key does not have', async () => {
        await expect(plan('externalPool', { options: { drep: 'current' } })).resolves.toMatchObject(
            {
                steps: [{ payload: { drepId: CARDANO_ALWAYS_ABSTAIN_DREP_ID } }],
            },
        );
    });

    it.each(['not-a-drep', 42, EVERSTAKE_DREP_CIP105])(
        'refuses a delegation voting for the DRep %p',
        async drep => {
            await expect(plan('notDelegated', { options: { drep } })).rejects.toThrow(
                new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.invalidDrep),
            );
        },
    );

    it.each(['stake', 'vote'] as const)('refuses a %s without a DRep choice', async operation => {
        await expect(plan('everstake', { operation })).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.drepOptionRequired),
        );
    });

    it.each(['stake', 'vote', 'unstake', 'claim'] as const)(
        'refuses a %s with an option it does not know, rather than its default',
        async operation => {
            await expect(
                plan('everstake', { operation, options: { dRep: 'current' } }),
            ).rejects.toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.unknownOption));
        },
    );

    it('refuses to plan on a registered key whose staking it cannot read', async () => {
        const account = mockCardanoStakingAccount('everstake');
        const staking = account.misc?.staking;

        if (staking === undefined) throw new Error('The everstake account has no staking.');

        await expect(
            planCardanoOperation({
                descriptor,
                delegationPools,
                account: { ...account, misc: { staking: { ...staking, rewards: '' } } },
                position: null,
                productInfo,
                operation: 'stake',
                amount: null,
                options: toCardanoDrepOptions({ kind: 'current' }),
            }),
        ).rejects.toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.accountNotReady));
    });

    it.each([
        ['stake', '1005250000'],
        ['vote', '0'],
        ['unstake', '1005250000'],
    ] as const)(
        'takes the amount a %s moves, which its bounds name, and refuses another',
        async (operation, fixedAmount) => {
            await expect(
                plan('everstake', { operation, options: ABSTAIN_OPTIONS }),
            ).resolves.toMatchObject({ amount: fixedAmount });
            await expect(
                plan('everstake', {
                    operation,
                    amount: stakingAmountSchema.parse(fixedAmount),
                    options: ABSTAIN_OPTIONS,
                }),
            ).resolves.toMatchObject({ amount: fixedAmount });
            await expect(
                plan('everstake', {
                    operation,
                    amount: stakingAmountSchema.parse('1000000'),
                    options: ABSTAIN_OPTIONS,
                }),
            ).rejects.toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.amountFixed));
        },
    );

    it('votes for a DRep as one device-only step', async () => {
        const planned = await plan('everstake', {
            operation: 'vote',
            options: { drep: CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID },
        });

        assertStakingPlan(planned);
        expect(planned).toMatchObject({
            operation: 'vote',
            targets: [],
            steps: [
                {
                    id: 'vote',
                    kind: 'vote',
                    review: 'device-only',
                    payload: { kind: 'vote', drepId: CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID },
                },
            ],
        });
    });

    it.each<[string, CardanoStakingScenario, string]>([
        ['by its id', 'everstake', MOCK_CARDANO_EVERSTAKE_DREP_ID],
        ['by its uppercase id', 'everstake', MOCK_CARDANO_EVERSTAKE_DREP_ID.toUpperCase()],
        ['to abstain', 'everstakeAbstainDrep', CARDANO_ALWAYS_ABSTAIN_DREP_ID],
    ])(
        'refuses a vote for the DRep the key already votes for, %s',
        async (_name, scenario, drepId) => {
            await expect(
                plan(scenario, {
                    operation: 'vote',
                    options: toCardanoDrepOptions({ kind: 'drep', drepId }),
                }),
            ).rejects.toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.voteUnchanged));
        },
    );

    it('refuses a vote while a transaction of the key is pending', async () => {
        const position = mockStakingPosition({
            pendingTransactions: [{ txid: 'pending', operation: 'unstake' }],
        });

        await expect(
            plan('everstake', { operation: 'vote', position, options: ABSTAIN_OPTIONS }),
        ).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.operationUnavailable),
        );
    });

    it('refuses a vote that keeps the current one, since there is nothing to sign', async () => {
        await expect(
            plan('everstake', { operation: 'vote', options: { drep: 'current' } }),
        ).rejects.toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.voteUnchanged));
    });

    it('refuses a vote for a DRep it cannot decode', async () => {
        await expect(
            plan('everstake', { operation: 'vote', options: { drep: 'not-a-drep' } }),
        ).rejects.toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.invalidDrep));
    });

    it('refuses a vote on a key that is not registered', async () => {
        await expect(
            plan('notDelegated', { operation: 'vote', options: ABSTAIN_OPTIONS }),
        ).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.stakeKeyNotRegistered),
        );
    });

    it('deregisters a stake key as one device-only step', async () => {
        await expect(plan('everstake', { operation: 'unstake' })).resolves.toMatchObject({
            operation: 'unstake',
            amount: '1005250000',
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

    it('withdraws the whole reward balance as one device-only step', async () => {
        await expect(plan('everstake', { operation: 'claim' })).resolves.toMatchObject({
            operation: 'claim',
            amount: '5250000',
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
                new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.stakeKeyNotRegistered),
            );
        },
    );

    it.each(['unstake', 'claim'] as const)(
        'refuses a %s that would withdraw rewards without a DRep',
        async operation => {
            await expect(plan('everstakeMissingDrep', { operation })).rejects.toThrow(
                new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.missingDrep),
            );
        },
    );

    it('deregisters a key without rewards whatever its DRep', async () => {
        await expect(plan('everstakeNoRewards', { operation: 'unstake' })).resolves.toMatchObject({
            steps: [{ id: 'deregister' }],
        });
    });

    it('takes a claim of the whole reward balance and refuses a part of it', async () => {
        await expect(
            plan('everstake', { operation: 'claim', amount: stakingAmountSchema.parse('5250000') }),
        ).resolves.toMatchObject({ amount: '5250000' });
        await expect(
            plan('everstake', { operation: 'claim', amount: stakingAmountSchema.parse('1000000') }),
        ).rejects.toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.amountFixed));
    });

    it('refuses a claim without rewards', async () => {
        await expect(plan('everstakeNoRewards', { operation: 'claim' })).rejects.toThrow(
            new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.nothingToClaim),
        );
    });

    it.each(['withdraw', 'redelegate'] as const)('refuses a %s', async operation => {
        await expect(plan('everstake', { operation })).rejects.toThrow(
            new StakingAdapterError(STAKING_OPERATION_ERROR_CODES.notSupported),
        );
    });
});
