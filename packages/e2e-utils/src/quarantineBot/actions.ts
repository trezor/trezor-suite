import type { Action, TestExplorerItem, TestResultItem } from '../currentsApi/types';

/**
 * Normalise a test's title path into individual parts.
 *
 * The Currents explorer returns `titlePath` as an array when populated, but
 * often omits it entirely and instead concatenates all parts (spec, describe
 * blocks, test name) into the bare `title` field separated by ' > '.
 * Splitting on that separator gives the same individual strings that the UI
 * produces when you enter path parts manually.
 */
export function normalizeTitlePath(test: TestExplorerItem): string[] {
    const raw = test.titlePath && test.titlePath.length > 0 ? test.titlePath : [test.title];

    return raw.flatMap(part => part.split(' > '));
}

export interface TestIdentity {
    spec: string;
    titlePath: string[];
}

// The spec is part of the key because the same title path exists in several spec files.
export function toTestKey({ spec, titlePath }: TestIdentity): string {
    return JSON.stringify({ spec, titlePath });
}

export function parseTestKey(key: string): TestIdentity {
    return JSON.parse(key) as TestIdentity;
}

export function getTestKey(test: TestExplorerItem): string {
    return toTestKey({ spec: test.spec, titlePath: normalizeTitlePath(test) });
}

// Actions without a `file` condition give no key.
export function extractKeyFromAction(action: Action): string | undefined {
    const conds = action.matcher?.cond ?? [];
    const titlePath = conds.find(
        c => c.type === 'titlePath' && (c.op === 'incAll' || c.op === 'eq'),
    )?.value;
    const file = conds.find(c => c.type === 'file' && (c.op === 'in' || c.op === 'eq'))?.value;
    const spec = Array.isArray(file) ? file[0] : file;

    if (!Array.isArray(titlePath) || typeof spec !== 'string') {
        return undefined;
    }

    return toTestKey({ spec, titlePath });
}

const EVIDENCE_STATUS_LABEL: Record<TestResultItem['status'], string> = {
    passed: 'PASS',
    failed: 'FAIL',
    skipped: 'SKIP',
    pending: 'PEND',
};

const EVIDENCE_BRANCH_MAX_WIDTH = 40;

export function formatEvidence(results: TestResultItem[]): string {
    const branchWidth = Math.min(
        EVIDENCE_BRANCH_MAX_WIDTH,
        Math.max(0, ...results.map(r => r.commit.branch.length)),
    );

    const fitBranch = (branch: string) =>
        (branch.length > branchWidth ? `${branch.slice(0, branchWidth - 1)}…` : branch).padEnd(
            branchWidth,
        );

    return results
        .map(r => {
            const status = EVIDENCE_STATUS_LABEL[r.status];
            const branch = fitBranch(r.commit.branch);
            const sha = r.commit.sha.slice(0, 7);
            const flaky = r.flaky ? '  flaky' : '';

            return `     ${status}  ${branch}  ${sha}  run ${r.runId}${flaky}`;
        })
        .join('\n');
}

/**
 * Compute failure stats from a list of individual execution results.
 */
export function computeStats(results: TestResultItem[]): {
    executions: number;
    failures: number;
    passes: number;
    failureRate: number;
} {
    const executions = results.length;
    const failures = results.filter(r => r.status === 'failed' || r.status === 'skipped').length;
    const passes = results.filter(r => r.status === 'passed').length;
    const failureRate = executions > 0 ? failures / executions : 0;

    return { executions, failures, passes, failureRate };
}
