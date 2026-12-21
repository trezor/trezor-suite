import { dialog, app as electronApp } from 'electron';

import {
    getUnsafeSwitches,
    getUnsafeSwitchesPerEnv,
    showUnsafeSwitchesAlertAndExit,
} from './unsafe-switches';

jest.mock('electron', () => ({
    app: { commandLine: { hasSwitch: jest.fn() }, exit: jest.fn() },
    dialog: { showErrorBox: jest.fn() },
}));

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

describe(getUnsafeSwitchesPerEnv.name, () => {
    const originalIsCodesignBuild = process.env.IS_CODESIGN_BUILD;

    beforeEach(() => {
        jest.mocked(electronApp.commandLine.hasSwitch).mockImplementation(switchName =>
            ['tor', 'remote-debugging-pipe'].includes(switchName),
        );
    });

    afterEach(() => {
        process.env.IS_CODESIGN_BUILD = originalIsCodesignBuild;
    });

    it('returns the unsafe switches in a codesigned build', () => {
        process.env.IS_CODESIGN_BUILD = 'true';

        expect(getUnsafeSwitchesPerEnv()).toEqual(['remote-debugging-pipe']);
    });

    it('allows unsafe switches in a build that is not codesigned', () => {
        process.env.IS_CODESIGN_BUILD = 'false';

        expect(getUnsafeSwitchesPerEnv()).toEqual([]);
    });
});

describe(showUnsafeSwitchesAlertAndExit.name, () => {
    it('names the unsafe switches in the alert and exits', () => {
        showUnsafeSwitchesAlertAndExit(['remote-debugging-pipe', 'inspect']);

        expect(dialog.showErrorBox).toHaveBeenCalledWith(
            'Unsafe switches are not allowed',
            expect.stringContaining('--remote-debugging-pipe, --inspect'),
        );
        expect(electronApp.exit).toHaveBeenCalledWith(1);
    });
});
