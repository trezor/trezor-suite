import * as fixtures from './__fixtures__/cardanoDrep';
import {
    areCardanoDrepIdsEqual,
    decodeCardanoDrepId,
    getCardanoDrepId,
    isCardanoDrepIdCip129,
    normalizeCardanoDrepId,
    validateCardanoDrep,
} from './cardanoDrep';

describe('cardano DRep ids', () => {
    fixtures.validateCardanoDrep.forEach(f => {
        it(`validateCardanoDrep: ${f.description}`, () => {
            expect(validateCardanoDrep(f.drepId)).toBe(f.result);
        });
    });

    fixtures.decodeCardanoDrepId.forEach(f => {
        it(`decodeCardanoDrepId: ${f.description}`, () => {
            expect(decodeCardanoDrepId(f.drepId)).toEqual(f.result);
        });
    });

    fixtures.normalizeCardanoDrepId.forEach(f => {
        it(`normalizeCardanoDrepId: ${f.description}`, () => {
            expect(normalizeCardanoDrepId(f.drepId)).toBe(f.result);
        });
    });

    it('normalizeCardanoDrepId: normalizing a canonical id changes nothing', () => {
        fixtures.normalizeCardanoDrepId.forEach(f => {
            const normalizedDrepId = normalizeCardanoDrepId(f.drepId);

            if (normalizedDrepId === null) return;

            expect(normalizeCardanoDrepId(normalizedDrepId)).toBe(normalizedDrepId);
        });
    });

    fixtures.isCardanoDrepIdCip129.forEach(f => {
        it(`isCardanoDrepIdCip129: ${f.description}`, () => {
            expect(isCardanoDrepIdCip129(f.drepId)).toBe(f.result);
        });
    });

    fixtures.areCardanoDrepIdsEqual.forEach(f => {
        it(`areCardanoDrepIdsEqual: ${f.description}`, () => {
            expect(areCardanoDrepIdsEqual(f.drepIdA, f.drepIdB)).toBe(f.result);
            expect(areCardanoDrepIdsEqual(f.drepIdB, f.drepIdA)).toBe(f.result);
        });
    });

    fixtures.getCardanoDrepId.forEach(f => {
        it(`getCardanoDrepId: ${f.description}`, () => {
            expect(getCardanoDrepId(f.drep)).toBe(f.result);
        });
    });
});
