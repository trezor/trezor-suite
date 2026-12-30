import { type TrxStats } from '@suite-common/earn-staking-api';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type TronVote } from '@trezor/blockchain-link-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    applyRepresentativeSelection,
    applyVoteReassignment,
    getAllocatedVotesTotal,
    getCurrentVoteAllocations,
    getRemainingVotes,
    getRepresentativeApr,
    getRepresentativeName,
    getTotalVotes,
    getVotingDelegationAnalyticsValue,
    hasTooManyRepresentatives,
    parseVoteAllocations,
    parseVoteCount,
    splitVotesEvenly,
} from './voteUtils';

const REPRESENTATIVE_A = 'TN3W4H6rK2ce4vX9YnFQHwKENnHjoxb3m9';
const REPRESENTATIVE_B = 'TKWJhMU8NAviZ9TN5hroaFQPZ83FNctzz4';
const CUSTOM_ADDRESS = 'TVDGpn4hCSzJ5nkHPLetk8KQBtwaTppnkr';

const representatives: TrxStats = [
    { address: REPRESENTATIVE_A, name: 'P2P.org', url: 'https://p2p.org', apr: 3.27 },
    { address: REPRESENTATIVE_B, name: 'Luganodes', url: 'https://luganodes.com', apr: 3.28 },
];

type TronVotingInfo = { totalVotingPower?: string; votes?: TronVote[] };

const buildTronAccount = (stakingInfo?: TronVotingInfo) =>
    mockWalletAccount(
        { symbol: asNetworkSymbol('trx') },
        { networkType: 'tron', misc: { tronResources: { stakingInfo } } },
    );

describe('getTotalVotes', () => {
    it('counts the whole votes of the voting power', () => {
        expect(getTotalVotes(buildTronAccount({ totalVotingPower: '31.9' }))).toBe(31);
    });

    it('is zero without staking info', () => {
        expect(getTotalVotes(buildTronAccount())).toBe(0);
    });

    it('is zero for an account of another network', () => {
        expect(getTotalVotes(mockWalletAccount({ symbol: asNetworkSymbol('eth') }))).toBe(0);
    });
});

describe('getCurrentVoteAllocations', () => {
    it('maps the current votes to allocations with numeric counts', () => {
        const account = buildTronAccount({
            votes: [
                { address: REPRESENTATIVE_A, voteCount: '16' },
                { address: REPRESENTATIVE_B, voteCount: '15' },
            ],
        });

        expect(getCurrentVoteAllocations(account)).toEqual([
            { address: REPRESENTATIVE_A, count: 16 },
            { address: REPRESENTATIVE_B, count: 15 },
        ]);
    });

    it('leaves out votes with no counted power', () => {
        const account = buildTronAccount({
            votes: [
                { address: REPRESENTATIVE_A, voteCount: '0' },
                { address: REPRESENTATIVE_B, voteCount: '5' },
            ],
        });

        expect(getCurrentVoteAllocations(account)).toEqual([
            { address: REPRESENTATIVE_B, count: 5 },
        ]);
    });

    it('returns no allocations when the staking info is missing', () => {
        expect(getCurrentVoteAllocations(buildTronAccount())).toEqual([]);
    });
});

describe('getAllocatedVotesTotal', () => {
    it('sums the votes across allocations', () => {
        expect(
            getAllocatedVotesTotal([
                { address: REPRESENTATIVE_A, count: 16 },
                { address: REPRESENTATIVE_B, count: 30 },
            ]),
        ).toBe(46);
    });

    it('is zero for no allocations', () => {
        expect(getAllocatedVotesTotal([])).toBe(0);
    });
});

describe('hasTooManyRepresentatives', () => {
    const allocate = (voted: number, unvoted = 0) => [
        ...Array.from({ length: voted }, (_, index) => ({ address: `voted-${index}`, count: 1 })),
        ...Array.from({ length: unvoted }, (_, index) => ({
            address: `unvoted-${index}`,
            count: 0,
        })),
    ];

    it('allows as many representatives as the device signs in one vote', () => {
        expect(hasTooManyRepresentatives(allocate(9))).toBe(false);
        expect(hasTooManyRepresentatives(allocate(10))).toBe(true);
    });

    it('does not count the representatives given no vote', () => {
        expect(hasTooManyRepresentatives(allocate(9, 3))).toBe(false);
    });
});

describe('splitVotesEvenly', () => {
    it('splits the votes into whole shares, giving the remainder to the first shares', () => {
        expect(splitVotesEvenly({ votes: 46, shares: 3 })).toEqual([16, 15, 15]);
    });

    it('splits evenly divisible votes equally', () => {
        expect(splitVotesEvenly({ votes: 10, shares: 2 })).toEqual([5, 5]);
    });

    it('returns empty shares when there is nothing to split', () => {
        expect(splitVotesEvenly({ votes: 0, shares: 2 })).toEqual([0, 0]);
    });

    it('returns no shares when nobody receives them', () => {
        expect(splitVotesEvenly({ votes: 46, shares: 0 })).toEqual([]);
    });
});

describe('parseVoteCount', () => {
    it.each([
        ['7', 7],
        [' 7 ', 7],
        ['007', 7],
        ['0', 0],
    ])('parses %j as %i', (value, expected) => {
        expect(parseVoteCount(value)).toBe(expected);
    });

    it.each([[''], ['   '], ['-5'], ['1.5'], ['1e3'], ['abc']])(
        'rejects %j as not a whole number of votes',
        value => {
            expect(parseVoteCount(value)).toBeNull();
        },
    );
});

describe('parseVoteAllocations', () => {
    it('keeps rows with an address and a parsable count, including zero', () => {
        expect(
            parseVoteAllocations([
                { address: REPRESENTATIVE_A, votes: '16' },
                { address: REPRESENTATIVE_B, votes: '0' },
            ]),
        ).toEqual([
            { address: REPRESENTATIVE_A, count: 16 },
            { address: REPRESENTATIVE_B, count: 0 },
        ]);
    });

    it('leaves out rows without an address or with an unparsable count', () => {
        expect(
            parseVoteAllocations([
                { address: '', votes: '16' },
                { address: REPRESENTATIVE_A, votes: 'x' },
                { address: REPRESENTATIVE_B, votes: '30' },
            ]),
        ).toEqual([{ address: REPRESENTATIVE_B, count: 30 }]);
    });
});

describe('getRemainingVotes', () => {
    it('subtracts the assigned votes from the total', () => {
        expect(
            getRemainingVotes({
                totalVotes: 46,
                allocations: [
                    { address: REPRESENTATIVE_A, votes: '16' },
                    { address: REPRESENTATIVE_B, votes: '30' },
                ],
            }),
        ).toBe(0);
    });

    it('goes negative when more votes are assigned than available', () => {
        expect(
            getRemainingVotes({
                totalVotes: 46,
                allocations: [{ address: REPRESENTATIVE_A, votes: '50' }],
            }),
        ).toBe(-4);
    });

    it('ignores rows that cannot be parsed', () => {
        expect(
            getRemainingVotes({
                totalVotes: 46,
                allocations: [
                    { address: REPRESENTATIVE_A, votes: '16' },
                    { address: REPRESENTATIVE_B, votes: '' },
                ],
            }),
        ).toBe(30);
    });
});

describe('getRepresentativeName and getRepresentativeApr', () => {
    it('resolves a representative published by the API', () => {
        expect(getRepresentativeName(REPRESENTATIVE_A, representatives)).toBe('P2P.org');
        expect(getRepresentativeApr(REPRESENTATIVE_A, representatives)).toBe(3.27);
    });

    it('is undefined for a custom address or while the list is not loaded', () => {
        expect(getRepresentativeName(CUSTOM_ADDRESS, representatives)).toBeUndefined();
        expect(getRepresentativeApr(CUSTOM_ADDRESS, representatives)).toBeUndefined();
        expect(getRepresentativeName(REPRESENTATIVE_A, undefined)).toBeUndefined();
    });
});

describe('getVotingDelegationAnalyticsValue', () => {
    it('reports published representatives by address and custom ones as the literal custom', () => {
        expect(
            getVotingDelegationAnalyticsValue(
                [
                    { address: REPRESENTATIVE_A, count: 16 },
                    { address: CUSTOM_ADDRESS, count: 15 },
                ],
                representatives,
            ),
        ).toBe(`${REPRESENTATIVE_A},custom`);
    });

    it('leaves out representatives without votes', () => {
        expect(
            getVotingDelegationAnalyticsValue(
                [
                    { address: REPRESENTATIVE_A, count: 16 },
                    { address: REPRESENTATIVE_B, count: 0 },
                ],
                representatives,
            ),
        ).toBe(REPRESENTATIVE_A);
    });
});

describe('applyRepresentativeSelection', () => {
    it('removes only the shown representatives the user unchecked', () => {
        expect(
            applyRepresentativeSelection({
                allocations: [
                    { address: REPRESENTATIVE_A, votes: '16' },
                    { address: REPRESENTATIVE_B, votes: '30' },
                ],
                shownAddresses: [REPRESENTATIVE_A, REPRESENTATIVE_B],
                selectedAddresses: [REPRESENTATIVE_B],
                totalVotes: 46,
            }),
        ).toEqual([{ address: REPRESENTATIVE_B, votes: '30' }]);
    });

    it('splits the unassigned votes evenly among the newly selected ones, appended in order', () => {
        expect(
            applyRepresentativeSelection({
                allocations: [{ address: REPRESENTATIVE_A, votes: '16' }],
                shownAddresses: [REPRESENTATIVE_A],
                selectedAddresses: [REPRESENTATIVE_B, REPRESENTATIVE_A, CUSTOM_ADDRESS],
                totalVotes: 46,
            }),
        ).toEqual([
            { address: REPRESENTATIVE_A, votes: '16' },
            { address: REPRESENTATIVE_B, votes: '15' },
            { address: CUSTOM_ADDRESS, votes: '15' },
        ]);
    });

    it('keeps an allocation that arrived while the modal was open and was never shown', () => {
        expect(
            applyRepresentativeSelection({
                allocations: [{ address: REPRESENTATIVE_A, votes: '16' }],
                shownAddresses: [],
                selectedAddresses: [REPRESENTATIVE_B],
                totalVotes: 46,
            }),
        ).toEqual([
            { address: REPRESENTATIVE_A, votes: '16' },
            { address: REPRESENTATIVE_B, votes: '30' },
        ]);
    });

    it('gives newly selected representatives nothing when no votes are left', () => {
        expect(
            applyRepresentativeSelection({
                allocations: [{ address: REPRESENTATIVE_A, votes: '46' }],
                shownAddresses: [REPRESENTATIVE_A],
                selectedAddresses: [REPRESENTATIVE_A, REPRESENTATIVE_B],
                totalVotes: 46,
            }),
        ).toEqual([
            { address: REPRESENTATIVE_A, votes: '46' },
            { address: REPRESENTATIVE_B, votes: '0' },
        ]);
    });
});

describe('applyVoteReassignment', () => {
    it('applies the edited counts and keeps rows the draft did not cover', () => {
        expect(
            applyVoteReassignment({
                allocations: [
                    { address: REPRESENTATIVE_A, votes: '16' },
                    { address: REPRESENTATIVE_B, votes: '30' },
                ],
                reassignedAllocations: [{ address: REPRESENTATIVE_B, votes: '20' }],
            }),
        ).toEqual([
            { address: REPRESENTATIVE_A, votes: '16' },
            { address: REPRESENTATIVE_B, votes: '20' },
        ]);
    });

    it('ignores draft rows for representatives no longer allocated', () => {
        expect(
            applyVoteReassignment({
                allocations: [{ address: REPRESENTATIVE_A, votes: '16' }],
                reassignedAllocations: [
                    { address: REPRESENTATIVE_A, votes: '10' },
                    { address: REPRESENTATIVE_B, votes: '6' },
                ],
            }),
        ).toEqual([{ address: REPRESENTATIVE_A, votes: '10' }]);
    });
});
