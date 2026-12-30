import {
    type PlanOperationParams,
    STAKING_OPERATION_ERROR_CODES,
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    assertStakingPlan,
    stakingAmountSchema,
    toTronResourceOptions,
    toTronVoteOptions,
} from '@suite-common/earn-staking-common';
import {
    MOCK_STAKING_NOW_SECONDS,
    MOCK_TRON_EXTERNAL_SR,
    MOCK_TRON_LUGANODES_SR,
    MOCK_TRON_P2P_ORG_SR,
    type TronStakingScenario,
    mockTronStakingAccount,
} from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { createTronNativeProductDescriptor } from './descriptor';
import { TRON_NATIVE_PRODUCT_MESSAGE_SYSTEM_FEATURES } from './messageSystemFeatures';
import { planTronNativeOperation } from './plan';
import { getTronNativeProductPosition } from './position';
import { getTronSuperRepresentatives } from './utils';
import { luganodesProvider } from '../../../providers/luganodes';
import { p2pProvider } from '../../../providers/p2p';

const trxSymbol = asNetworkSymbol('trx');

const descriptor = createTronNativeProductDescriptor({
    networkSymbol: trxSymbol,
    messageSystemFeatures: TRON_NATIVE_PRODUCT_MESSAGE_SYSTEM_FEATURES,
});

const superRepresentatives = getTronSuperRepresentatives({
    networkSymbol: trxSymbol,
    providers: [luganodesProvider, p2pProvider],
});

const plan = (scenario: TronStakingScenario, overrides: Partial<PlanOperationParams>) => {
    const account = mockTronStakingAccount(scenario);

    return planTronNativeOperation({
        descriptor,
        superRepresentatives,
        account,
        position: getTronNativeProductPosition({
            descriptor,
            superRepresentatives,
            account,
            productInfo: null,
            transactions: [],
        }),
        productInfo: null,
        operation: 'stake',
        amount: null,
        options: {},
        ...overrides,
    });
};

const STAKE_AMOUNT = stakingAmountSchema.parse('100000000');
const BANDWIDTH_OPTIONS = toTronResourceOptions('bandwidth');
const VOTE_OPTIONS = toTronVoteOptions([
    { address: MOCK_TRON_LUGANODES_SR, votes: 600 },
    { address: MOCK_TRON_P2P_ORG_SR, votes: 400 },
]);

describe('planTronNativeOperation', () => {
    beforeAll(() => {
        jest.useFakeTimers().setSystemTime(MOCK_STAKING_NOW_SECONDS * 1000);
    });

    afterAll(() => {
        jest.useRealTimers();
    });

    it('plans a stake as a freeze that confirms before the vote, which takes its allocation later and confirms too', async () => {
        const planned = await plan('none', { amount: STAKE_AMOUNT, options: BANDWIDTH_OPTIONS });

        assertStakingPlan(planned);
        expect(planned).toEqual({
            productId: descriptor.id,
            operation: 'stake',
            amount: STAKE_AMOUNT,
            options: BANDWIDTH_OPTIONS,
            targets: [],
            steps: [
                {
                    id: 'freeze',
                    kind: 'freeze',
                    awaitConfirmation: true,
                    review: 'app-and-device',
                    transactionFlow: 'freeze',
                    payload: { kind: 'freeze', amount: STAKE_AMOUNT, resource: 'bandwidth' },
                },
                {
                    id: 'vote',
                    kind: 'vote',
                    awaitConfirmation: true,
                    review: 'app-and-device',
                    payload: { kind: 'vote', votes: null },
                },
            ],
        });
    });

    it.each([
        [
            'no amount',
            { amount: null, options: BANDWIDTH_OPTIONS },
            STAKING_PRODUCT_ERROR_CODES.amountRequired,
        ],
        [
            'an amount below the minimum stake',
            { amount: stakingAmountSchema.parse('999999'), options: BANDWIDTH_OPTIONS },
            STAKING_PRODUCT_ERROR_CODES.amountBelowMinimum,
        ],
        [
            // The account holds 500 TRX; the reserve pays the fee of the vote that follows.
            'an amount that leaves no reserve for the vote',
            { amount: stakingAmountSchema.parse('499500001'), options: BANDWIDTH_OPTIONS },
            STAKING_PRODUCT_ERROR_CODES.amountAboveMaximum,
        ],
        [
            'no resource',
            { amount: STAKE_AMOUNT, options: {} },
            STAKING_PRODUCT_ERROR_CODES.resourceRequired,
        ],
        [
            'a resource the network has none of',
            { amount: STAKE_AMOUNT, options: { resource: 'cpu' } },
            STAKING_PRODUCT_ERROR_CODES.invalidResource,
        ],
        [
            'an option it does not take',
            { amount: STAKE_AMOUNT, options: { ...BANDWIDTH_OPTIONS, ...VOTE_OPTIONS } },
            STAKING_PRODUCT_ERROR_CODES.unknownOption,
        ],
    ])('refuses a stake with %s', async (_name, overrides, code) => {
        await expect(plan('none', overrides)).rejects.toThrow(new StakingAdapterError(code));
    });

    it('plans a stake of the most the balance allows with the reserve for the vote', async () => {
        await expect(
            plan('none', {
                amount: stakingAmountSchema.parse('499500000'),
                options: BANDWIDTH_OPTIONS,
            }),
        ).resolves.toMatchObject({ amount: '499500000' });
    });

    it('plans a vote naming the representatives with their providers, an outside one as external', async () => {
        const planned = await plan('frozenNotVoted', {
            operation: 'vote',
            options: toTronVoteOptions([
                { address: MOCK_TRON_LUGANODES_SR, votes: 600 },
                { address: MOCK_TRON_EXTERNAL_SR, votes: 400 },
            ]),
        });

        assertStakingPlan(planned);
        expect(planned).toMatchObject({
            operation: 'vote',
            amount: null,
            targets: [
                { address: MOCK_TRON_LUGANODES_SR, providerId: 'luganodes' },
                { address: MOCK_TRON_EXTERNAL_SR, providerId: 'external' },
            ],
            steps: [
                {
                    id: 'vote',
                    awaitConfirmation: true,
                    payload: {
                        kind: 'vote',
                        votes: {
                            [MOCK_TRON_LUGANODES_SR]: '600000000',
                            [MOCK_TRON_EXTERNAL_SR]: '400000000',
                        },
                    },
                },
            ],
        });
    });

    it('drops the representatives given no votes from the vote', async () => {
        const planned = await plan('votedSplit', {
            operation: 'vote',
            options: toTronVoteOptions([
                { address: MOCK_TRON_LUGANODES_SR, votes: 1000 },
                { address: MOCK_TRON_P2P_ORG_SR, votes: 0 },
            ]),
        });

        expect(planned.targets).toEqual([
            { address: MOCK_TRON_LUGANODES_SR, providerId: 'luganodes' },
        ]);
        expect(planned.steps[0]?.payload).toEqual({
            kind: 'vote',
            votes: { [MOCK_TRON_LUGANODES_SR]: '1000000000' },
        });
    });

    it.each([
        [
            'nothing frozen to vote with',
            'none',
            { options: VOTE_OPTIONS },
            STAKING_PRODUCT_ERROR_CODES.operationUnavailable,
        ],
        ['no allocation', 'frozenNotVoted', {}, STAKING_PRODUCT_ERROR_CODES.votesRequired],
        [
            'more votes than the voting power',
            'frozenNotVoted',
            { options: toTronVoteOptions([{ address: MOCK_TRON_LUGANODES_SR, votes: 1001 }]) },
            STAKING_PRODUCT_ERROR_CODES.votesAboveVotingPower,
        ],
        [
            'an amount',
            'frozenNotVoted',
            { options: VOTE_OPTIONS, amount: STAKE_AMOUNT },
            STAKING_PRODUCT_ERROR_CODES.amountFixed,
        ],
        [
            'an option it does not take',
            'frozenNotVoted',
            { options: { ...VOTE_OPTIONS, ...BANDWIDTH_OPTIONS } },
            STAKING_PRODUCT_ERROR_CODES.unknownOption,
        ],
    ] satisfies [string, TronStakingScenario, Partial<PlanOperationParams>, string][])(
        'refuses a vote with %s',
        async (_name, scenario, overrides, code) => {
            await expect(plan(scenario, { operation: 'vote', ...overrides })).rejects.toThrow(
                new StakingAdapterError(code),
            );
        },
    );

    it('plans an unstake of a resource within what is frozen for it', async () => {
        const planned = await plan('votedLuganodes', {
            operation: 'unstake',
            amount: stakingAmountSchema.parse('500000000'),
            options: toTronResourceOptions('energy'),
        });

        assertStakingPlan(planned);
        expect(planned).toMatchObject({
            amount: '500000000',
            targets: [],
            steps: [
                {
                    id: 'unstake',
                    awaitConfirmation: true,
                    payload: { kind: 'unstake', amount: '500000000', resource: 'energy' },
                },
            ],
        });
    });

    it.each([
        ['more than is frozen for the resource', 'energy', '1000000001'],
        ['a resource nothing is frozen for', 'bandwidth', '1'],
    ])('refuses an unstake of %s', async (_name, resource, amount) => {
        await expect(
            plan('votedLuganodes', {
                operation: 'unstake',
                amount: stakingAmountSchema.parse(amount),
                options: { resource },
            }),
        ).rejects.toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked));
    });

    it('refuses an unstake while the chain holds the most unstakes still unlocking', async () => {
        await expect(
            plan('unstakingAtLimit', {
                operation: 'unstake',
                amount: stakingAmountSchema.parse('1000000'),
                options: toTronResourceOptions('energy'),
            }),
        ).rejects.toThrow(new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.unstakeLimitReached));
    });

    it('plans a withdrawal of what has expired, as the plan amount', async () => {
        const planned = await plan('unstakingWithdrawable', { operation: 'withdraw' });

        assertStakingPlan(planned);
        expect(planned).toMatchObject({
            amount: '300000000',
            steps: [{ id: 'withdraw', awaitConfirmation: true, payload: { kind: 'withdraw' } }],
        });
    });

    it.each([
        [
            'nothing has expired',
            'unstakingPending',
            {},
            STAKING_PRODUCT_ERROR_CODES.nothingToWithdraw,
        ],
        [
            'another amount is asked',
            'unstakingWithdrawable',
            { amount: stakingAmountSchema.parse('1') },
            STAKING_PRODUCT_ERROR_CODES.amountFixed,
        ],
    ] satisfies [string, TronStakingScenario, Partial<PlanOperationParams>, string][])(
        'refuses a withdrawal when %s',
        async (_name, scenario, overrides, code) => {
            await expect(plan(scenario, { operation: 'withdraw', ...overrides })).rejects.toThrow(
                new StakingAdapterError(code),
            );
        },
    );

    it('plans a claim of the whole reward, as the plan amount', async () => {
        const planned = await plan('votedLuganodes', { operation: 'claim' });

        assertStakingPlan(planned);
        expect(planned).toMatchObject({
            amount: '1500000',
            steps: [{ id: 'claim', awaitConfirmation: true, payload: { kind: 'claim' } }],
        });
    });

    it.each([
        [
            'the reward is on cooldown',
            'rewardsOnCooldown',
            {},
            STAKING_PRODUCT_ERROR_CODES.nothingToClaim,
        ],
        ['there is no reward', 'frozenNotVoted', {}, STAKING_PRODUCT_ERROR_CODES.nothingToClaim],
        [
            'another amount is asked',
            'votedLuganodes',
            { amount: stakingAmountSchema.parse('1') },
            STAKING_PRODUCT_ERROR_CODES.amountFixed,
        ],
    ] satisfies [string, TronStakingScenario, Partial<PlanOperationParams>, string][])(
        'refuses a claim when %s',
        async (_name, scenario, overrides, code) => {
            await expect(plan(scenario, { operation: 'claim', ...overrides })).rejects.toThrow(
                new StakingAdapterError(code),
            );
        },
    );

    it('does not redelegate', async () => {
        await expect(plan('votedLuganodes', { operation: 'redelegate' })).rejects.toThrow(
            new StakingAdapterError(STAKING_OPERATION_ERROR_CODES.notSupported),
        );
    });
});
