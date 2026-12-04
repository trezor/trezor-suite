import {
    type ReportedMeasurement,
    formatCommentSection,
    formatDashboardSection,
    formatMarkdownReport,
    mergeMeasurements,
    perfReportComment,
    readSectionMeasurements,
} from './markdown';

const measurement = (key: string, current = 100): ReportedMeasurement => ({
    key,
    runs: 1,
    report: {
        scenario: key,
        overLimit: false,
        unlimited: false,
        metrics: [
            {
                key: 'totalBlockingTimeMs',
                label: 'Total Blocking Time',
                unit: 'ms',
                baseline: 90,
                current,
                limit: 200,
                ratioToLimit: current / 200,
                exceededLimit: false,
            },
        ],
    },
});

const LABEL = 'desktop / group 1';

const publish = (existingBody: string | undefined, measurements: ReportedMeasurement[]) =>
    perfReportComment({
        existingBody,
        label: LABEL,
        section: formatCommentSection(
            mergeMeasurements(
                readSectionMeasurements({ body: existingBody, label: LABEL }),
                measurements,
            ),
            { heading: LABEL },
        ),
    });

const overLimitMeasurement = (key: string): ReportedMeasurement => {
    const base = measurement(key, 300);

    return {
        ...base,
        report: {
            ...base.report,
            overLimit: true,
            metrics: base.report.metrics.map(metric => ({ ...metric, exceededLimit: true })),
        },
    };
};

const summaryOf = (section: string) => section.match(/<summary>(.*)<\/summary>/)?.[1];

describe(formatMarkdownReport.name, () => {
    // Only a handful of flows are profiled, so a passing run has to stay a statement about those
    // flows rather than a verdict on the pull request.
    it('names what it measured instead of passing the pull request', () => {
        const summary = summaryOf(formatMarkdownReport([measurement('wallet-discovery')]));

        expect(summary).toContain('Following e2e flows within limits');
        expect(summary).not.toContain('🟢');
    });

    it('still calls out a scenario that went over its limit', () => {
        const summary = summaryOf(formatMarkdownReport([overLimitMeasurement('wallet-discovery')]));

        expect(summary).toContain('Over limit');
        expect(summary).toContain('wallet-discovery');
    });

    it('says when the numbers were traced, so nobody reads the overhead as a regression', () => {
        const report = formatMarkdownReport([measurement('wallet-discovery')], { profiled: true });

        expect(report).toContain('Recorded with Lighthouse attached');
    });

    it('says nothing of the kind about an ordinary run', () => {
        expect(formatMarkdownReport([measurement('wallet-discovery')])).not.toContain('Lighthouse');
    });
});

describe(readSectionMeasurements.name, () => {
    it('reads back what a section was rendered from', () => {
        const body = publish(undefined, [measurement('wallet-discovery')]);

        expect(readSectionMeasurements({ body, label: LABEL })).toEqual([
            measurement('wallet-discovery'),
        ]);
    });

    it('reads nothing from a body without the section', () => {
        expect(readSectionMeasurements({ body: 'nothing here', label: LABEL })).toEqual([]);
    });

    it('reads nothing from another label, so sections cannot bleed into one another', () => {
        const body = publish(undefined, [measurement('wallet-discovery')]);

        expect(readSectionMeasurements({ body, label: 'web / group 2' })).toEqual([]);
    });
});

describe(mergeMeasurements.name, () => {
    it('keeps what was reported before and adds what is new', () => {
        expect(
            mergeMeasurements([measurement('account-switch')], [measurement('wallet-discovery')]),
        ).toEqual([measurement('account-switch'), measurement('wallet-discovery')]);
    });

    it('lets the newer measurement of a scenario win', () => {
        expect(
            mergeMeasurements(
                [measurement('account-switch', 100)],
                [measurement('account-switch', 300)],
            ),
        ).toEqual([measurement('account-switch', 300)]);
    });
});

// The orchestrator runs a Playwright process per test file, so one job publishes several times under
// the same section label, each time knowing only its own file's scenarios.
describe(formatCommentSection.name, () => {
    it('sums a job up in one line, linked to its run', () => {
        const section = formatCommentSection(
            [measurement('wallet-discovery'), overLimitMeasurement('account-switch')],
            { heading: LABEL, runUrl: 'https://example.test/run' },
        );

        expect(section.split('\n')[0]).toBe(
            `- [${LABEL}](https://example.test/run): 1/2 flows within limits`,
        );
    });

    it('leaves the tables to the job summary', () => {
        expect(formatCommentSection([measurement('wallet-discovery')])).not.toContain('|');
    });
});

describe('the pull request comment', () => {
    it('points at the develop trends instead of repeating the numbers', () => {
        const body = publish(undefined, [measurement('wallet-discovery')]);

        expect(body).toContain('dashboard/index.html?platform=web&branch=develop');
        expect(body).toContain('dashboard/index.html?platform=desktop&branch=develop');
        expect(body).not.toContain('<details');
    });
});

describe('publishing a section twice', () => {
    it('holds the scenarios of both publishes', () => {
        const first = publish(undefined, [measurement('multi-account-discovery')]);
        const second = publish(first, [measurement('wallet-discovery')]);

        expect(second).toContain('2/2 flows within limits');
        expect(
            readSectionMeasurements({ body: second, label: LABEL }).map(({ key }) => key),
        ).toEqual(['multi-account-discovery', 'wallet-discovery']);
    });

    it('renders one section, not one per publish', () => {
        const second = publish(publish(undefined, [measurement('a')]), [measurement('b')]);

        expect(second.match(/PERF-E2E-SECTION:[^:]+:START/g)).toHaveLength(1);
    });

    it('leaves the section of another job alone', () => {
        const other = perfReportComment({
            existingBody: undefined,
            label: 'web / group 2',
            section: formatMarkdownReport([measurement('web-scenario')], {
                heading: 'web / group 2',
            }),
        });
        const body = publish(other, [measurement('wallet-discovery')]);

        expect(
            readSectionMeasurements({ body, label: 'web / group 2' }).map(({ key }) => key),
        ).toEqual(['web-scenario']);
    });
});

describe(formatDashboardSection.name, () => {
    it('links the pull request on the dashboard and the commit the numbers came from', () => {
        const params = {
            platform: 'desktop',
            measurementCount: 3,
            dashboardUrl: 'https://dashboard',
            commitId: 'ec599e58884046a4',
        };

        expect(formatDashboardSection(params)).toBe(
            '- 📊 **desktop**: [this pull request on the dashboard](https://dashboard) — 3 measurement(s) from `ec599e588`',
        );
        expect(formatDashboardSection({ ...params, runUrl: 'https://run' })).toMatch(
            /from \[`ec599e588`\]\(https:\/\/run\)$/,
        );
    });
});

describe('comparing against a baseline', () => {
    // measurement() reads 100 against a baseline of 90: 11 % worse.
    it('lists each moved metric under the job line, with its change', () => {
        const section = formatCommentSection(
            [{ ...measurement('wallet-discovery'), baselineSource: 'develop' }],
            {
                heading: LABEL,
                baselineSource: 'develop',
            },
        );

        expect(section.split('\n').slice(0, 2)).toEqual([
            `- ${LABEL}: 1/1 flows within limits · vs develop: 1 worse, 0 better`,
            '  - ▲ +11 % `wallet-discovery` Total Blocking Time: 100 ms',
        ]);
    });

    it('says so when nothing moved beyond noise', () => {
        const section = formatCommentSection(
            [{ ...measurement('wallet-discovery', 92), baselineSource: 'develop' }],
            {
                heading: LABEL,
                baselineSource: 'develop',
            },
        );

        expect(section.split('\n')[0]).toBe(
            `- ${LABEL}: 1/1 flows within limits · no change beyond ±5 % vs develop`,
        );
    });

    it('does not compare a profiled job, whose numbers carry the tracer', () => {
        const section = formatCommentSection([measurement('wallet-discovery')], {
            heading: LABEL,
            baselineSource: 'develop',
            profiled: true,
        });

        expect(section.split('\n')[0]).toBe(
            `- ${LABEL}: 1/1 flows within limits · profiled, not compared with develop`,
        );
        expect(section).not.toContain('▲');
    });

    it('marks the change in the job summary table and explains the marks', () => {
        const report = formatMarkdownReport([measurement('wallet-discovery')], {
            baselineSource: 'develop',
        });

        expect(report).toContain('<br>▲ +11 %');
        expect(report).toContain('against the develop baseline');
        expect(formatMarkdownReport([measurement('wallet-discovery')])).not.toContain('▲');
    });
});

describe('a section merging rows from several runs', () => {
    it('reads each row against its own baseline, and leaves a traced row out', () => {
        const section = formatCommentSection(
            [
                { ...measurement('wallet-discovery'), baselineSource: 'develop' },
                { ...measurement('send-flow'), baselineSource: 'budgets.ts' },
                { ...measurement('account-switch'), baselineSource: 'develop', profiled: true },
            ],
            { heading: LABEL, baselineSource: 'develop' },
        );

        expect(section.split('\n').slice(0, 3)).toEqual([
            `- ${LABEL}: 3/3 flows within limits · vs develop / budgets.ts: 2 worse, 0 better`,
            '  - ▲ +11 % `wallet-discovery` Total Blocking Time: 100 ms (vs develop)',
            '  - ▲ +11 % `send-flow` Total Blocking Time: 100 ms (vs budgets.ts)',
        ]);
        expect(section).not.toContain('`account-switch`');
    });

    it('does not compare a row from an older comment, which does not say what it was read against', () => {
        const section = formatCommentSection(
            [
                measurement('wallet-discovery'),
                { ...measurement('send-flow', 92), baselineSource: 'develop' },
            ],
            { heading: LABEL, baselineSource: 'develop' },
        );

        expect(section.split('\n')[0]).toBe(
            `- ${LABEL}: 2/2 flows within limits · no change beyond ±5 % vs develop`,
        );
    });

    it('keeps those per-row facts when the section is read back for a later merge', () => {
        const body = perfReportComment({
            label: LABEL,
            section: formatCommentSection(
                [{ ...measurement('account-switch'), baselineSource: 'develop', profiled: true }],
                { heading: LABEL },
            ),
        });

        expect(readSectionMeasurements({ body, label: LABEL })[0]).toMatchObject({
            baselineSource: 'develop',
            profiled: true,
        });
    });
});

describe('the develop trend links', () => {
    it('links only the platforms that have a develop trend', () => {
        const body = perfReportComment({
            label: LABEL,
            section: formatCommentSection([measurement('wallet-discovery')]),
            trendPlatforms: ['desktop'],
        });

        expect(body).toContain('dashboard/index.html?platform=desktop&branch=develop');
        expect(body).not.toContain('platform=web');
    });

    it('drops the line when no platform has one', () => {
        const body = perfReportComment({
            label: LABEL,
            section: formatCommentSection([measurement('wallet-discovery')]),
            trendPlatforms: [],
        });

        expect(body).not.toContain('Trends on develop');
    });
});
