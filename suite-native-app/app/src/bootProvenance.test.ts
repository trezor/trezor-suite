import { formatBootLogLine, logBootProvenance } from './bootProvenance';

describe('formatBootLogLine', () => {
    it('writes the prefix, one space and the JS commit as a single JSON line', () => {
        expect(formatBootLogLine('1a851d43')).toBe('__TREZOR_E2E_BOOT__ {"jsCommit":"1a851d43"}');
    });

    it('writes null when the build did not set the commit', () => {
        expect(formatBootLogLine(undefined)).toBe('__TREZOR_E2E_BOOT__ {"jsCommit":null}');
    });
});

describe('logBootProvenance', () => {
    const originalDetoxBuildEnv = process.env.EXPO_PUBLIC_IS_DETOX_BUILD;
    let logSpy: jest.SpyInstance;

    beforeEach(() => {
        logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
        process.env.EXPO_PUBLIC_SUITE_JS_COMMIT = '1a851d43';
    });

    afterEach(() => {
        process.env.EXPO_PUBLIC_IS_DETOX_BUILD = originalDetoxBuildEnv;
        delete process.env.EXPO_PUBLIC_SUITE_JS_COMMIT;
        logSpy.mockRestore();
    });

    it('emits the JS commit in a Detox test build', () => {
        process.env.EXPO_PUBLIC_IS_DETOX_BUILD = 'true';

        logBootProvenance();

        expect(logSpy).toHaveBeenCalledWith(formatBootLogLine('1a851d43'));
    });

    it('stays silent outside a Detox test build', () => {
        delete process.env.EXPO_PUBLIC_IS_DETOX_BUILD;

        logBootProvenance();

        expect(logSpy).not.toHaveBeenCalled();
    });
});
