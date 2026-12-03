import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { collectPerformanceReport } from './collectPerformance';
import { createSample, toSampleLine } from './fixtures';

describe('collectPerformanceReport', () => {
    let appDir: string;
    let logSpy: jest.SpyInstance;

    const reportPath = () => path.join(appDir, 'artifacts', 'performance', 'perf-report.json');
    const loggedOutput = () => logSpy.mock.calls.flat().join('\n');

    beforeEach(() => {
        appDir = fs.mkdtempSync(path.join(os.tmpdir(), 'perf-collect-'));
        const testDir = path.join(appDir, 'artifacts', 'android.emu.release', 'opens home');
        fs.mkdirSync(testDir, { recursive: true });
        fs.writeFileSync(
            path.join(testDir, 'device.log'),
            `${toSampleLine(createSample('home'))}\n`,
        );

        jest.spyOn(process, 'cwd').mockReturnValue(appDir);
        logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    });

    afterEach(() => {
        delete process.env.TEST_ENV_LOG_PASSPHRASE;
        jest.restoreAllMocks();
        fs.rmSync(appDir, { recursive: true, force: true });
    });

    it('writes the report from the samples in the device logs', () => {
        collectPerformanceReport(['android.emu.release']);

        expect(JSON.parse(fs.readFileSync(reportPath(), 'utf8'))).toMatchObject({
            screens: expect.anything(),
        });
    });

    it('writes nothing when the report holds a wallet credential, and names only the variable', () => {
        // The screen name stands in for a credential that reached the report.
        process.env.TEST_ENV_LOG_PASSPHRASE = 'home';

        collectPerformanceReport(['android.emu.release']);

        expect(fs.existsSync(reportPath())).toBe(false);
        expect(loggedOutput()).toContain('TEST_ENV_LOG_PASSPHRASE');
        expect(loggedOutput()).not.toContain('home');
    });
});
