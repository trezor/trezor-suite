import { toTronResourceOptions, toTronVoteOptions } from './tronStakingOptions';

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
});
