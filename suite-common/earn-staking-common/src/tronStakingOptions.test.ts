import {
    getTronResourceOption,
    getTronVoteAllocation,
    toTronResourceOptions,
    toTronVoteOptions,
} from './tronStakingOptions';

const LUGANODES = 'TLuganodesVoteWitnessAddress000000';
const P2P = 'TP2pOrgVoteWitnessAddress0000000000';

describe('the tron options', () => {
    it('names the resource', () => {
        expect(toTronResourceOptions('energy')).toEqual({ resource: 'energy' });
    });

    it('names the votes of each representative in sun', () => {
        expect(
            toTronVoteOptions([
                { address: LUGANODES, votes: 600 },
                { address: P2P, votes: 400 },
            ]),
        ).toEqual({ votes: { [LUGANODES]: '600000000', [P2P]: '400000000' } });
    });

    it('reads the resource back, and none from options that name no resource', () => {
        expect(getTronResourceOption(toTronResourceOptions('energy'))).toBe('energy');
        expect(getTronResourceOption({})).toBeNull();
        expect(getTronResourceOption({ resource: 'storage' })).toBeNull();
    });

    it('reads the allocation back in whole votes, without a representative given none', () => {
        const allocation = [
            { address: LUGANODES, votes: 600 },
            { address: P2P, votes: 0 },
        ];

        expect(getTronVoteAllocation(toTronVoteOptions(allocation))).toEqual([
            { address: LUGANODES, votes: 600 },
        ]);
    });

    it('reads no allocation from options that carry none', () => {
        expect(getTronVoteAllocation({})).toEqual([]);
        expect(getTronVoteAllocation({ votes: 'all' })).toEqual([]);
    });
});
