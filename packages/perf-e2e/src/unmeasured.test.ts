import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { formatUnmeasuredWarning, looksUnmeasured, reportUnmeasured } from './unmeasured';

describe('looksUnmeasured', () => {
    const busy = { longTaskCount: 100 };

    it('flags a multi-second interaction without a single long task where long tasks are usual', () => {
        expect(looksUnmeasured({ longTaskCount: 0, interactionDurationMs: 8300 }, busy)).toBe(true);
    });

    it('accepts a short interaction, a long one with long tasks, and one without a duration', () => {
        expect(looksUnmeasured({ longTaskCount: 0, interactionDurationMs: 1800 }, busy)).toBe(
            false,
        );
        expect(looksUnmeasured({ longTaskCount: 3, interactionDurationMs: 8300 }, busy)).toBe(
            false,
        );
        expect(looksUnmeasured({ longTaskCount: 0, interactionDurationMs: null }, busy)).toBe(
            false,
        );
        expect(looksUnmeasured({ longTaskCount: null, interactionDurationMs: 8300 }, busy)).toBe(
            false,
        );
    });

    it('claims nothing for a scenario whose baseline has no long tasks, or no baseline', () => {
        const idle = { longTaskCount: 0, interactionDurationMs: 8300 };

        expect(looksUnmeasured(idle, { longTaskCount: 0 })).toBe(false);
        expect(looksUnmeasured(idle, undefined)).toBe(false);
    });
});

describe('reportUnmeasured', () => {
    const shards = [
        { shard: 'desktop-3', detail: '2 perf.measure call(s) ran without the instrumentation' },
        { shard: '1', detail: 'no instrumented screen reported a sample' },
    ];

    let directory: string;

    beforeEach(() => {
        directory = fs.mkdtempSync(path.join(os.tmpdir(), 'perf-unmeasured-'));
    });

    afterEach(() => {
        fs.rmSync(directory, { recursive: true, force: true });
    });

    it('warns on the run and lists every shard in the job summary', () => {
        const log = jest.fn();
        const summaryPath = path.join(directory, 'summary.md');

        reportUnmeasured(shards, { log, summaryPath });

        expect(log.mock.calls.map(([message]) => message)).toEqual(
            shards.map(formatUnmeasuredWarning),
        );
        expect(fs.readFileSync(summaryPath, 'utf8')).toBe(
            [
                '### Performance not measured',
                '',
                '- Shard `desktop-3`: 2 perf.measure call(s) ran without the instrumentation.',
                '- Shard `1`: no instrumented screen reported a sample.',
                '',
                '',
            ].join('\n'),
        );
    });

    it('stays silent when every shard measured', () => {
        const log = jest.fn();
        const summaryPath = path.join(directory, 'summary.md');

        reportUnmeasured([], { log, summaryPath });

        expect(log).not.toHaveBeenCalled();
        expect(fs.existsSync(summaryPath)).toBe(false);
    });

    it('is a workflow warning that never fails the run', () => {
        expect(formatUnmeasuredWarning(shards[1]!)).toBe(
            '::warning title=Performance not measured::Shard 1: no instrumented screen reported a sample. Does not fail the run.',
        );
    });
});
