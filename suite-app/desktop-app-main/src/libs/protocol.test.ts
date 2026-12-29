import {
    getLaunchDeeplinkWithTrailingArgs,
    hasUnpermittedDeeplinkCharacters,
    isLaunchDeeplinkUnpermitted,
    isValidProtocol,
} from './protocol';

const PROTOCOLS = ['trezorsuite', 'bitcoin'];

describe('isValidProtocol', () => {
    it.each([
        'trezorsuite://walletconnect?uri=wc%3Aabc%402',
        'bitcoin:bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq?amount=0.0015&label=Coffee%20shop',
        'TrezorSuite://anchor-@general-settings/tor',
        'trezorsuite://hid-bridge',
    ])('accepts %s', uri => {
        expect(isValidProtocol(uri, PROTOCOLS)).toBe(true);
    });

    it.each([
        'trezorsuite://x" -- --open-devtools',
        'bitcoin:addr?label=Coffee shop',
        'trezorsuitex://wallet',
        'https://trezor.io',
        '',
        'trezorsuite',
    ])('rejects %s', uri => {
        expect(isValidProtocol(uri, PROTOCOLS)).toBe(false);
    });
});

describe('hasUnpermittedDeeplinkCharacters', () => {
    it.each([
        'trezorsuite://walletconnect?uri=wc%3Aabc%402',
        'bitcoin:bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq?amount=0.0015&label=Coffee%20shop',
        'trezorsuite://anchor-@general-settings/tor',
        'bitcoin:addr?label=a-b',
        'trezorsuite://x--log-write',
    ])('permits %s', deeplink => {
        expect(hasUnpermittedDeeplinkCharacters(deeplink)).toBe(false);
    });

    it.each([
        'bitcoin:addr?label=Coffee shop',
        'bitcoin:addr?label=tab\there',
        'trezorsuite://x"',
        'trezorsuite://x" -- --open-devtools"',
    ])('rejects %s', deeplink => {
        expect(hasUnpermittedDeeplinkCharacters(deeplink)).toBe(true);
    });
});

describe('getLaunchDeeplinkWithTrailingArgs', () => {
    it('returns undefined when not launched via deep link', () => {
        expect(
            getLaunchDeeplinkWithTrailingArgs(['suite.exe', '--open-devtools'], PROTOCOLS),
        ).toBeUndefined();
    });

    it('returns a regular deep link unchanged', () => {
        expect(
            getLaunchDeeplinkWithTrailingArgs(
                ['suite', '--no-sandbox', 'bitcoin:addr?amount=1'],
                PROTOCOLS,
            ),
        ).toBe('bitcoin:addr?amount=1');
    });

    it('rejoins arguments accidentally split to multiple args', () => {
        const argv = ['Trezor Suite.exe', 'trezorsuite://x', '--', '--open-devtools', ''];

        expect(getLaunchDeeplinkWithTrailingArgs(argv, PROTOCOLS)).toBe(
            'trezorsuite://x -- --open-devtools ',
        );
    });

    it('matches the scheme case-insensitively', () => {
        expect(
            getLaunchDeeplinkWithTrailingArgs(['suite', 'TrezorSuite://x', '--tor'], PROTOCOLS),
        ).toBe('TrezorSuite://x --tor');
    });
});

describe(isLaunchDeeplinkUnpermitted.name, () => {
    const mockLaunch = (argv: string[]) => {
        jest.replaceProperty(process, 'argv', argv);
        // Webpack inlines an array here, while assigning to `process.env` would turn it into a string.
        jest.replaceProperty(process, 'env', {
            ...process.env,
            PROTOCOLS: PROTOCOLS as unknown as string,
        });
    };

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('accepts a launch without a deep link', () => {
        mockLaunch(['suite', '--open-devtools']);

        expect(isLaunchDeeplinkUnpermitted()).toBe(false);
    });

    it('accepts a launch with a regular deep link', () => {
        mockLaunch(['suite', 'bitcoin:addr?amount=1']);

        expect(isLaunchDeeplinkUnpermitted()).toBe(false);
    });

    it('refuses a launch with a deep link split to multiple args', () => {
        mockLaunch(['suite', 'trezorsuite://x', '--', '--open-devtools']);

        expect(isLaunchDeeplinkUnpermitted()).toBe(true);
    });
});
