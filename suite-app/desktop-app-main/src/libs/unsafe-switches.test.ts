import { dialog, app as electronApp } from 'electron';

import { exitIfUnsafeSwitchesInCodesignBuild, getUnsafeSwitches } from './unsafe-switches';

jest.mock('electron', () => ({
    app: { commandLine: { hasSwitch: jest.fn() }, exit: jest.fn() },
    dialog: { showErrorBox: jest.fn() },
}));

const mockSwitches = (switchNames: string[]) =>
    jest
        .mocked(electronApp.commandLine.hasSwitch)
        .mockImplementation(switchName => switchNames.includes(switchName));

describe(getUnsafeSwitches.name, () => {
    it('returns the unsafe switches present', () => {
        const commandLine = {
            hasSwitch: (switchName: string) =>
                ['tor', 'remote-debugging-port', 'inspect-brk'].includes(switchName),
        };

        expect(getUnsafeSwitches(commandLine)).toEqual(['remote-debugging-port', 'inspect-brk']);
    });

    it('returns nothing without unsafe switches', () => {
        expect(getUnsafeSwitches({ hasSwitch: () => false })).toEqual([]);
    });
});

describe(exitIfUnsafeSwitchesInCodesignBuild.name, () => {
    const originalIsCodesignBuild = process.env.IS_CODESIGN_BUILD;

    afterEach(() => {
        process.env.IS_CODESIGN_BUILD = originalIsCodesignBuild;
        jest.clearAllMocks();
    });

    it('exits a codesigned build started with an unsafe switch', () => {
        process.env.IS_CODESIGN_BUILD = 'true';
        mockSwitches(['remote-debugging-pipe']);

        expect(exitIfUnsafeSwitchesInCodesignBuild()).toBe(true);
        expect(dialog.showErrorBox).toHaveBeenCalledWith(
            'Unsafe switches are not allowed',
            expect.stringContaining('--remote-debugging-pipe'),
        );
        expect(electronApp.exit).toHaveBeenCalledWith(1);
    });

    it('keeps a codesigned build started without an unsafe switch running', () => {
        process.env.IS_CODESIGN_BUILD = 'true';
        mockSwitches(['tor']);

        expect(exitIfUnsafeSwitchesInCodesignBuild()).toBe(false);
        expect(electronApp.exit).not.toHaveBeenCalled();
    });

    it('allows unsafe switches in a build that is not codesigned', () => {
        process.env.IS_CODESIGN_BUILD = 'false';
        mockSwitches(['inspect']);

        expect(exitIfUnsafeSwitchesInCodesignBuild()).toBe(false);
        expect(electronApp.exit).not.toHaveBeenCalled();
    });
});
