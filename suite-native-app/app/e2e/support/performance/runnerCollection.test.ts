import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { collectPerformanceReport } from './collectPerformance';
import { runAllProjects } from '../../trezorDetoxRunner/runner';

jest.mock('../../trezorDetoxRunner/currentsUpload', () => ({ uploadToCurrents: jest.fn() }));
jest.mock('../../trezorDetoxRunner/detox', () => ({ runProjectSafely: jest.fn(() => false) }));
jest.mock('../../trezorDetoxRunner/detoxArtifacts', () => ({
    listDetoxArtifactsRootDirs: jest.fn(() => []),
    findNewDetoxArtifactsRootDir: jest.fn(() => undefined),
}));
jest.mock('../../trezorDetoxRunner/junitReport', () => ({
    processJUnitReport: jest.fn(() => false),
}));
jest.mock('../../trezorDetoxRunner/testAttempts', () => ({
    readTestAttempts: jest.fn(() => ({})),
}));
jest.mock('./collectPerformance', () => ({ collectPerformanceReport: jest.fn() }));

describe('the runner collecting performance', () => {
    let directory: string;

    beforeEach(() => {
        directory = fs.mkdtempSync(path.join(os.tmpdir(), 'perf-runner-'));
        jest.spyOn(console, 'log').mockImplementation(() => {});
    });

    afterEach(() => {
        fs.rmSync(directory, { recursive: true, force: true });
        jest.restoreAllMocks();
    });

    it("expects samples from the shard's `// @perf` file its project runs", async () => {
        const testFile = path.join(directory, 'receive.test.ts');
        fs.writeFileSync(testFile, "// @perf\ndescribe('Receive [@androidOnly @T3T1]', () => {});");

        await runAllProjects(
            [{ projectName: 'T3T1', target: 'android.emu.debug', grep: '^(?=.*@T3T1)' }],
            true,
            [testFile],
        );

        expect(collectPerformanceReport).toHaveBeenCalledWith(['android.emu.debug'], {
            expectsSamples: true,
        });
    });
});
