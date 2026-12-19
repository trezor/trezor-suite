import type { StakingAccount } from '@suite-common/earn-staking-common';
import {
    mockStakingAccount,
    mockStakingTransaction,
} from '@suite-common/earn-staking-common/mocks';
import {
    MOCK_STAKING_NOW_SECONDS,
    MOCK_TRON_LUGANODES_SR,
    MOCK_TRON_P2P_ORG_SR,
    type TronStakingScenario,
    mockTronStakingAccount,
} from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { createTronNativeProductDescriptor } from './descriptor';
import { TRON_NATIVE_PRODUCT_MESSAGE_SYSTEM_FEATURES } from './messageSystemFeatures';
import { getTronNativeProductPosition } from './position';
import {
    getParsedTronStakingInfo,
    getTronClaimableReward,
    getTronStakingOperation,
    getTronSuperRepresentatives,
    getTronUnstakableAmount,
    getTronVotingPower,
    getTronWithdrawableAmount,
    isTronUnstakeLimitReached,
} from './utils';
import { luganodesProvider } from '../../../providers/luganodes';
import { p2pProvider } from '../../../providers/p2p';

type TronStakingInfo = NonNullable<
    NonNullable<NonNullable<StakingAccount['misc']>['tronResources']>['stakingInfo']
>;

const NOW_MS = MOCK_STAKING_NOW_SECONDS * 1000;

const mockTronAccount = (stakingInfo: Partial<TronStakingInfo>): StakingAccount => {
    const account = mockTronStakingAccount('votedLuganodes');
    const { tronResources } = account.misc;

    if (tronResources?.stakingInfo === undefined) {
        throw new Error('Expected the votedLuganodes fixture to carry staking info');
    }

    return {
        ...account,
        misc: {
            ...account.misc,
            tronResources: {
                ...tronResources,
                stakingInfo: { ...tronResources.stakingInfo, ...stakingInfo },
            },
        },
    };
};

describe('utils', () => {
    describe('getParsedTronStakingInfo', () => {
        it('reads the frozen balance, votes, rewards and resources in sun', () => {
            expect(
                getParsedTronStakingInfo({ account: mockTronStakingAccount('votedSplit') }),
            ).toEqual({
                frozen: '1000000000',
                staked: '1000000000',
                frozenByResource: { energy: '1000000000', bandwidth: '0' },
                delegatedByResource: { energy: '0', bandwidth: '0' },
                votingPower: '1000000000',
                unstakingBatches: [],
                votes: [
                    { address: MOCK_TRON_LUGANODES_SR, amount: '500000000' },
                    { address: MOCK_TRON_P2P_ORG_SR, amount: '500000000' },
                ],
                unallocatedVotingPower: '0',
                unclaimedReward: '1500000',
                rewardClaimAvailableAt: null,
            });
        });

        it('counts delegated TRX as staked next to the frozen balance', () => {
            expect(
                getParsedTronStakingInfo({
                    account: mockTronAccount({
                        stakedBalance: '600000000',
                        stakedBalanceEnergy: '600000000',
                        delegatedBalanceEnergy: '300000000',
                        delegatedBalanceBandwidth: '100000000',
                    }),
                }),
            ).toMatchObject({
                frozen: '600000000',
                staked: '1000000000',
                delegatedByResource: { energy: '300000000', bandwidth: '100000000' },
            });
        });

        it('reads the voting power in whole TRX', () => {
            expect(
                getParsedTronStakingInfo({
                    account: mockTronAccount({ totalVotingPower: '1000.5' }),
                })?.votingPower,
            ).toBe('1000000000');
        });

        it('reads the unfreeze batches with their expiry in milliseconds', () => {
            expect(
                getParsedTronStakingInfo({
                    account: mockTronStakingAccount('unstakingWithdrawable'),
                })?.unstakingBatches,
            ).toEqual([
                { amount: '300000000', availableAt: NOW_MS - 24 * 60 * 60 * 1000 },
                { amount: '200000000', availableAt: NOW_MS + 7 * 24 * 60 * 60 * 1000 },
            ]);
        });

        it('converts the unallocated voting power from TRX to sun', () => {
            expect(
                getParsedTronStakingInfo({ account: mockTronStakingAccount('frozenNotVoted') })
                    ?.unallocatedVotingPower,
            ).toBe('1000000000');
        });

        it('ends the claim cooldown a day after the last reward withdrawal', () => {
            expect(
                getParsedTronStakingInfo({ account: mockTronStakingAccount('rewardsOnCooldown') })
                    ?.rewardClaimAvailableAt,
            ).toBe(NOW_MS + 23 * 60 * 60 * 1000);
        });

        it('reads nothing from an account without staking info', () => {
            expect(
                getParsedTronStakingInfo({ account: mockTronStakingAccount('none') }),
            ).toBeNull();
            expect(
                getParsedTronStakingInfo({
                    account: mockStakingAccount({ symbol: asNetworkSymbol('trx') }),
                }),
            ).toBeNull();
        });

        it('leaves out a malformed vote and a malformed batch', () => {
            const stakingInfo = getParsedTronStakingInfo({
                account: mockTronAccount({
                    votes: [
                        { address: MOCK_TRON_LUGANODES_SR, voteCount: '600' },
                        { address: MOCK_TRON_P2P_ORG_SR, voteCount: 'many' },
                        { address: '', voteCount: '100' },
                        // @ts-expect-error Blockbook types the votes as objects.
                        null,
                    ],
                    unstakingBatches: [
                        { amount: '100000000', expireTime: MOCK_STAKING_NOW_SECONDS },
                        { amount: '-1', expireTime: MOCK_STAKING_NOW_SECONDS },
                        { amount: '100000000', expireTime: Number.NaN },
                        // @ts-expect-error Blockbook types the batches as objects.
                        null,
                    ],
                }),
            });

            expect(stakingInfo?.votes).toEqual([
                { address: MOCK_TRON_LUGANODES_SR, amount: '600000000' },
            ]);
            expect(stakingInfo?.unstakingBatches).toEqual([
                { amount: '100000000', availableAt: NOW_MS },
            ]);
        });

        it.each([
            { name: 'a hex address', address: '41a0e4d2b8c6f3c8e3b1d5b6f2a9c1e4d7b8a9c0d1' },
            { name: 'a broken checksum', address: `${MOCK_TRON_P2P_ORG_SR.slice(0, -1)}1` },
            { name: 'any other text', address: 'Luganodes' },
        ])('leaves out a vote for $name', ({ address }) => {
            expect(
                getParsedTronStakingInfo({
                    account: mockTronAccount({
                        votes: [
                            { address: MOCK_TRON_LUGANODES_SR, voteCount: '600' },
                            { address, voteCount: '400' },
                        ],
                    }),
                })?.votes,
            ).toEqual([{ address: MOCK_TRON_LUGANODES_SR, amount: '600000000' }]);
        });

        it('keeps the first vote for a repeated address', () => {
            expect(
                getParsedTronStakingInfo({
                    account: mockTronAccount({
                        votes: [
                            { address: MOCK_TRON_LUGANODES_SR, voteCount: '600' },
                            { address: MOCK_TRON_P2P_ORG_SR, voteCount: '300' },
                            { address: MOCK_TRON_LUGANODES_SR, voteCount: '100' },
                        ],
                    }),
                })?.votes,
            ).toEqual([
                { address: MOCK_TRON_LUGANODES_SR, amount: '600000000' },
                { address: MOCK_TRON_P2P_ORG_SR, amount: '300000000' },
            ]);
        });

        it('reads nothing from staking info with a malformed core amount', () => {
            expect(
                getParsedTronStakingInfo({ account: mockTronAccount({ unclaimedReward: '1.5' }) }),
            ).toBeNull();
            expect(
                getParsedTronStakingInfo({ account: mockTronAccount({ totalVotingPower: 'all' }) }),
            ).toBeNull();
            expect(
                getParsedTronStakingInfo({
                    account: mockTronAccount({ availableVotingPower: 'all' }),
                }),
            ).toBeNull();
        });

        it.each([
            { name: 'votes', stakingInfo: { votes: null } },
            { name: 'unstakingBatches', stakingInfo: { unstakingBatches: {} } },
        ])('reads nothing from staking info with malformed $name', ({ stakingInfo }) => {
            expect(
                // @ts-expect-error Blockbook types both lists as arrays.
                getParsedTronStakingInfo({ account: mockTronAccount(stakingInfo) }),
            ).toBeNull();
        });
    });
});

describe('getTronStakingOperation', () => {
    // A hostile backend could send a key of Object.prototype, which the store would freeze.
    it('reads no operation for a contract type of Object.prototype', () => {
        const transaction = mockStakingTransaction({ tronSpecific: { contractType: '__proto__' } });

        expect(getTronStakingOperation(transaction)).toBeUndefined();
    });
});

describe('the operation readers', () => {
    const trxSymbol = asNetworkSymbol('trx');
    const descriptor = createTronNativeProductDescriptor({
        networkSymbol: trxSymbol,
        messageSystemFeatures: TRON_NATIVE_PRODUCT_MESSAGE_SYSTEM_FEATURES,
    });
    const superRepresentatives = getTronSuperRepresentatives({
        networkSymbol: trxSymbol,
        providers: [luganodesProvider, p2pProvider],
    });

    const toPosition = (scenario: TronStakingScenario) =>
        getTronNativeProductPosition({
            descriptor,
            superRepresentatives,
            account: mockTronStakingAccount(scenario),
            productInfo: null,
            transactions: [],
        });

    beforeAll(() => {
        jest.useFakeTimers().setSystemTime(NOW_MS);
    });

    afterAll(() => {
        jest.useRealTimers();
    });

    it.each([
        ['votedLuganodes', 'energy', '1000000000'],
        ['votedLuganodes', 'bandwidth', '0'],
        ['none', 'energy', null],
    ] as const)(
        'reads what an unstake of %s may take from %s',
        (scenario, resource, unstakable) => {
            expect(getTronUnstakableAmount(toPosition(scenario), resource)).toBe(unstakable);
        },
    );

    it('tells when the chain holds the most unstakes still unlocking', () => {
        expect(isTronUnstakeLimitReached(toPosition('unstakingPending'))).toBe(false);
        expect(isTronUnstakeLimitReached(toPosition('unstakingAtLimit'))).toBe(true);
        expect(isTronUnstakeLimitReached(null)).toBe(false);
    });

    it.each([
        ['frozenNotVoted', '1000000000'],
        ['unstakingPending', '500000000'],
        ['none', null],
    ] as const)('reads the voting power a vote of %s allocates', (scenario, votingPower) => {
        expect(getTronVotingPower(toPosition(scenario))).toBe(votingPower);
    });

    it.each([
        ['unstakingWithdrawable', '300000000'],
        ['unstakingPending', null],
        ['none', null],
    ] as const)('reads what a withdrawal of %s brings in', (scenario, withdrawable) => {
        expect(getTronWithdrawableAmount(toPosition(scenario))).toBe(withdrawable);
    });

    it.each([
        ['votedLuganodes', '1500000'],
        ['rewardsOnCooldown', null],
        ['frozenNotVoted', null],
        ['none', null],
    ] as const)('reads what a claim of %s brings in', (scenario, rewards) => {
        expect(getTronClaimableReward(toPosition(scenario))).toBe(rewards);
    });
});
