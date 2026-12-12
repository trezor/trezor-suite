import { u32 } from './bytes';

describe('u32', () => {
    it('encodes 0 to 0xffffffff big-endian, and refuses anything else', () => {
        expect([...u32(0x01020304)]).toEqual([1, 2, 3, 4]);
        expect([...u32(0xffffffff)]).toEqual([255, 255, 255, 255]);
        for (const bad of [-1, 2 ** 32, 2 ** 32 + 6, 6.5, Number.NaN]) {
            expect(() => u32(bad)).toThrow(RangeError);
        }
    });
});
