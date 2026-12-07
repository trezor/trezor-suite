import { readFileSync } from 'fs';

/**
 * A `// @perf` line marks a test file that opens a measured screen (Home, Accounts, Receive, Send),
 * so a shard that ran it and logged no sample is told apart from a shard that had nothing to measure.
 * A comment rather than a title tag, because Currents and its quarantine rules key on test titles.
 */
const PERF_MARKER = /^\s*\/\/\s*@perf(?![\w-])/m;
const DESCRIBE_TITLE = /describe\(\s*(['"`])((?:(?!\1).)*)\1/g;

export const isPerfMarked = (source: string): boolean => PERF_MARKER.test(source);

const describeTitles = (source: string): string[] =>
    [...source.matchAll(DESCRIBE_TITLE)].map(match => match[2] ?? '');

/**
 * A project only runs the tests its grep selects, so a marked file counts only where one of the
 * shard's projects would run it. A project without a grep runs everything. Case-insensitive, as
 * Jest applies `testNamePattern`. Jest matches the full name, nested titles joined, so the file's
 * titles are matched joined too: on sibling `describe`s that errs toward a missed warning.
 */
const projectRuns = (source: string, grep: string | undefined): boolean => {
    if (grep === undefined) return true;
    const titles = describeTitles(source);

    return titles.length > 0 && new RegExp(grep, 'i').test(titles.join(' '));
};

export const expectsSamples = (
    sources: readonly string[],
    projectGreps: readonly (string | undefined)[],
): boolean =>
    sources
        .filter(isPerfMarked)
        .some(source => projectGreps.some(grep => projectRuns(source, grep)));

/** An unreadable file counts as unmarked: a missed warning beats a false one. */
const readSource = (file: string): string => {
    try {
        return readFileSync(file, 'utf8');
    } catch {
        return '';
    }
};

export const shardExpectsSamples = (
    testFiles: readonly string[],
    projectGreps: readonly (string | undefined)[],
): boolean => expectsSamples(testFiles.map(readSource), projectGreps);
