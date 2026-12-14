import { toCardanoDrepOptions } from './cardanoStakingOptions';

describe('toCardanoDrepOptions', () => {
    it('names the DRep by its id', () => {
        expect(toCardanoDrepOptions({ kind: 'drep', drepId: 'drep_always_abstain' })).toEqual({
            drep: 'drep_always_abstain',
        });
    });

    it('keeps the current vote', () => {
        expect(toCardanoDrepOptions({ kind: 'current' })).toEqual({ drep: 'current' });
    });
});
