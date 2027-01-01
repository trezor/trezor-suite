import { corruptedJws, unauthenticJws, validJws } from './__fixtures__/messageSystemActions';
import { verifyConfigJws } from './verifyConfigJws';

describe('verifyConfigJws', () => {
    it('returns the verified payload', () => {
        expect(verifyConfigJws(validJws).sequence).toBe(1);
    });

    it('rejects malformed input', () => {
        expect(() => verifyConfigJws(corruptedJws)).toThrow('Decoding of config failed');
    });

    it('rejects an invalid signature', () => {
        expect(() => verifyConfigJws(unauthenticJws)).toThrow('Config authenticity is invalid');
    });
});
