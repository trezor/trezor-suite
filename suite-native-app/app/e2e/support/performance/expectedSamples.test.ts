import { expectsSamples, isPerfMarked } from './expectedSamples';

const T3T1 = '^(?=.*@T3T1)(?!.*@T3W1)(?!.*@iosOnly)';
const NO_DEVICE = '^(?=.*@noDevice)(?!.*@iosOnly)';

const receive = "// @perf\ndescribe('Receive [@androidOnly @T3T1]', () => {});";
const accounts = '// @perf\ndescribe("Account management [@noDevice]", () => {});';
const unmarked = "describe('Settings [@androidOnly @T3T1]', () => {});";

describe('isPerfMarked', () => {
    it('finds the marker on its own comment line', () => {
        expect(isPerfMarked(receive)).toBe(true);
        expect(isPerfMarked("  //@perf\ndescribe('x', () => {});")).toBe(true);
    });

    it('ignores the tag anywhere but a line comment, and longer tags', () => {
        expect(isPerfMarked("describe('Receive [@T3T1 @perf]', () => {});")).toBe(false);
        expect(isPerfMarked("const a = 1; // @perf\ndescribe('x', () => {});")).toBe(false);
        expect(isPerfMarked("// @performance\ndescribe('x', () => {});")).toBe(false);
        expect(isPerfMarked("// @perf-later\ndescribe('x', () => {});")).toBe(false);
    });
});

describe('expectsSamples', () => {
    it('expects samples when a project runs a marked file', () => {
        expect(expectsSamples([unmarked, receive], [T3T1])).toBe(true);
        expect(expectsSamples([accounts], [T3T1, NO_DEVICE])).toBe(true);
    });

    it('expects none from unmarked files', () => {
        expect(expectsSamples([unmarked], [T3T1, NO_DEVICE])).toBe(false);
    });

    it('expects none from a marked file no project of the shard runs', () => {
        expect(expectsSamples([accounts], [T3T1])).toBe(false);
    });

    it('matches a grep case-insensitively, as Jest does', () => {
        expect(
            expectsSamples(
                ["// @perf\ndescribe('Receive [@androidOnly @t3t1]', () => {});"],
                [T3T1],
            ),
        ).toBe(true);
    });

    it('treats a project without a grep as running every file', () => {
        expect(expectsSamples([receive], [undefined])).toBe(true);
    });

    it('matches nested describe titles joined, as Jest matches the full test name', () => {
        const nested =
            "// @perf\ndescribe('Receive [@iosOnly]', () => {\n    describe('on T3T1 [@T3T1]', () => {});\n});";

        expect(expectsSamples([nested], [T3T1])).toBe(false);
    });
});
