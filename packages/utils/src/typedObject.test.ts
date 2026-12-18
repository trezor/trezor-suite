import { getOwnValue } from './typedObject';

const OPERATIONS: Readonly<Partial<Record<string, string>>> = { stake: 'stake' };

describe('getOwnValue', () => {
    it('reads a key of the table', () => {
        expect(getOwnValue(OPERATIONS, 'stake')).toBe('stake');
    });

    it('reads nothing for a key the table lacks', () => {
        expect(getOwnValue(OPERATIONS, 'transfer')).toBeUndefined();
    });

    it.each(['__proto__', 'constructor', 'toString', 'hasOwnProperty'])(
        'reads nothing for %s, which only Object.prototype has',
        key => {
            expect(getOwnValue(OPERATIONS, key)).toBeUndefined();
        },
    );
});
