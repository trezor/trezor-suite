import {
    type SolanaStakeAccount,
    type StakingAccount,
    type StakingTransaction,
} from '@suite-common/earn-staking-common';
import {
    mockStakingAccount,
    mockStakingTransaction,
} from '@suite-common/earn-staking-common/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { MAX_DEACTIVATE_ACCOUNTS_WITH_SPLIT } from '@trezor/network-solana/constants';

import {
    getSolanaExpectedEpochReward,
    getSolanaStakingOperation,
    getSolanaUnstakeSplit,
    parseSolanaStakeAccounts,
} from './utils';
import { toStakingAmount } from '../../utils/stakingAmounts';

describe('utils', () => {
    describe('getSolanaExpectedEpochReward', () => {
        // The yield-bearing stakes and epoch rewards of the P0.1 Solana snapshot, in lamports.
        it.each([
            { stake: '5000000000', expected: '854795' },
            { stake: '2000000000', expected: '341918' },
            { stake: '6000000000', expected: '1025753' },
            { stake: '0', expected: '0' },
        ])('earns $expected on $stake at 6.24 %', ({ stake, expected }) => {
            expect(
                getSolanaExpectedEpochReward({
                    yieldBearingStake: toStakingAmount(stake),
                    rate: 6.24,
                }),
            ).toBe(expected);
        });

        it('earns nothing without a rate', () => {
            expect(
                getSolanaExpectedEpochReward({
                    yieldBearingStake: toStakingAmount('5000000000'),
                    rate: null,
                }),
            ).toBe('0');
        });
    });

    describe('parseSolanaStakeAccounts', () => {
        const EVERSTAKE_VOTE_ACCOUNT = '9QU2QSxhb24FUX3Tu2FpczXjpK3VYrvRudywSZaM29mF';
        const OTHER_VOTE_ACCOUNT = 'ExternalValidatorPubkey111111111111111111111';

        const mockSolanaAccount = (misc: StakingAccount['misc']) =>
            mockStakingAccount({ symbol: asNetworkSymbol('sol'), misc });

        it('reads the Everstake and the external list', () => {
            const account = mockSolanaAccount({
                solStakingAccounts: [
                    {
                        status: 'active',
                        stake: '4000000000',
                        rentExemptReserve: '2282880',
                        voterPubkey: EVERSTAKE_VOTE_ACCOUNT,
                        activationEpoch: 790,
                    },
                ],
                solExternalStakingAccounts: [
                    {
                        status: 'deactivated',
                        stake: '1000000000',
                        rentExemptReserve: '2282880',
                        voterPubkey: OTHER_VOTE_ACCOUNT,
                        activationEpoch: 780,
                    },
                ],
                solEpoch: 800,
            });

            expect(parseSolanaStakeAccounts(account)).toEqual([
                {
                    status: 'active',
                    stake: '4000000000',
                    rentExemptReserve: '2282880',
                    voteAccount: EVERSTAKE_VOTE_ACCOUNT,
                    activationEpoch: 790,
                },
                {
                    status: 'deactivated',
                    stake: '1000000000',
                    rentExemptReserve: '2282880',
                    voteAccount: OTHER_VOTE_ACCOUNT,
                    activationEpoch: 780,
                },
            ]);
        });

        it('defaults a missing stake, vote account and activation epoch', () => {
            const account = mockSolanaAccount({
                solStakingAccounts: [{ status: 'activating', rentExemptReserve: '2282880' }],
            });

            expect(parseSolanaStakeAccounts(account)).toEqual([
                {
                    status: 'activating',
                    stake: '0',
                    rentExemptReserve: '2282880',
                    voteAccount: null,
                    activationEpoch: null,
                },
            ]);
        });

        it.each([
            { name: 'an unknown status', entry: { status: 'cooling', stake: '1000000000' } },
            {
                name: 'a stake that is not in base units',
                entry: { status: 'active', stake: '1.5' },
            },
            {
                name: 'a rent reserve that is not in base units',
                entry: { status: 'active', stake: '1000000000', rentExemptReserve: '-1' },
            },
        ])('leaves out an entry with $name', ({ entry }) => {
            const account = mockSolanaAccount({
                solStakingAccounts: [
                    { rentExemptReserve: '2282880', ...entry },
                    { status: 'active', stake: '2000000000', rentExemptReserve: '2282880' },
                ],
            });

            expect(parseSolanaStakeAccounts(account)).toEqual([
                {
                    status: 'active',
                    stake: '2000000000',
                    rentExemptReserve: '2282880',
                    voteAccount: null,
                    activationEpoch: null,
                },
            ]);
        });

        it('reads nothing from an account without staking data', () => {
            expect(parseSolanaStakeAccounts(mockSolanaAccount({}))).toEqual([]);
            expect(parseSolanaStakeAccounts(mockSolanaAccount(undefined))).toEqual([]);
        });
    });
});

describe('getSolanaStakingOperation', () => {
    // A hostile backend could send a key of Object.prototype, which the store would freeze.
    it('reads no operation for a stake type of Object.prototype', () => {
        const transaction = mockStakingTransaction({
            // The backend's data is not checked against the stake types it should send.
            solanaSpecific: {
                status: 'confirmed',
                stakeOperation: { type: '__proto__', amount: '1' },
            } as unknown as StakingTransaction['solanaSpecific'],
        });

        expect(getSolanaStakingOperation(transaction)).toBeUndefined();
    });
});

describe('getSolanaUnstakeSplit', () => {
    const stakeAccount = (stake: string, status: SolanaStakeAccount['status'] = 'active') => ({
        status,
        stake: toStakingAmount(stake),
        rentExemptReserve: toStakingAmount('2282880'),
        activationEpoch: 790,
    });

    it.each([
        {
            name: 'the whole of the one active account',
            stakeAccounts: [stakeAccount('5000000000')],
            amount: '5000000000',
            split: 'none',
        },
        {
            name: 'a part of the one active account',
            stakeAccounts: [stakeAccount('5000000000')],
            amount: '2000000000',
            split: 'valid',
        },
        {
            name: 'the smaller account whole and the larger one in part',
            stakeAccounts: [stakeAccount('5000000000'), stakeAccount('2000000000')],
            amount: '3000000000',
            split: 'valid',
        },
        {
            name: 'both accounts whole',
            stakeAccounts: [stakeAccount('5000000000'), stakeAccount('2000000000')],
            amount: '7000000000',
            split: 'none',
        },
        {
            name: 'more than the active stake, which the runtime refuses',
            stakeAccounts: [stakeAccount('5000000000')],
            amount: '6000000000',
            split: 'none',
        },
        {
            name: 'stake that is not active',
            stakeAccounts: [
                stakeAccount('5000000000', 'deactivating'),
                stakeAccount('5000000000', 'activating'),
            ],
            amount: '1000000000',
            split: 'none',
        },
        {
            name: 'no stake account',
            stakeAccounts: [],
            amount: '1000000000',
            split: 'none',
        },
        {
            name: 'less than the minimum delegation off one account',
            stakeAccounts: [stakeAccount('10000000000')],
            amount: '500000000',
            split: 'invalid',
        },
        {
            name: 'all but less than the minimum delegation of one account',
            stakeAccounts: [stakeAccount('10000000000')],
            amount: '9500000000',
            split: 'invalid',
        },
        {
            name: 'exactly the minimum delegation off one account, leaving the minimum',
            stakeAccounts: [stakeAccount('2000000000')],
            amount: '1000000000',
            split: 'valid',
        },
    ] as const)(
        'tells how unstaking $name splits an account',
        ({ stakeAccounts, amount, split }) => {
            expect(getSolanaUnstakeSplit({ stakeAccounts, amount: toStakingAmount(amount) })).toBe(
                split,
            );
        },
    );

    it('consumes the largest accounts first at the per-transaction cap and stops there', () => {
        const stakeAccounts = Array.from(
            { length: MAX_DEACTIVATE_ACCOUNTS_WITH_SPLIT },
            (_, index) => stakeAccount(`${index + 1}000000000`),
        );
        const totalStake = toStakingAmount(
            stakeAccounts.reduce((sum, { stake }) => sum + Number(stake), 0),
        );

        // Every account whole, from the largest down: nothing is split.
        expect(getSolanaUnstakeSplit({ stakeAccounts, amount: totalStake })).toBe('none');
        // The largest account alone does not cover it, so the second is split.
        expect(
            getSolanaUnstakeSplit({ stakeAccounts, amount: toStakingAmount('17000000000') }),
        ).toBe('valid');
    });
});
