import { readFileSync, writeFileSync } from 'fs';
import path from 'path';

import { REACT_COMPILER_FROZEN_READS_PATHS } from './reactCompiler';
import {
    OPT_OUT_SNAPSHOT_FILE,
    evaluateFrozenReadReport,
    evaluateOptOutSnapshot,
    formatOptOutSnapshot,
    scanDirectories,
} from './reactCompilerFrozenReads';

const snapshotPath = path.resolve(__dirname, '../../..', OPT_OUT_SNAPSHOT_FILE);

const readSnapshot = () => {
    try {
        return readFileSync(snapshotPath, 'utf-8');
    } catch {
        return '';
    }
};

/**
 * Fails the build on the four things the React Compiler won't catch, and would result in runtime
 * code bugs:
 * - `react-hook-form` accessor read during render
 * - a cached spread of `useForm()`'s return value with no `formState` in its key
 * - a cached read of form state react-hook-form edits in place
 * - an impure render-scoped value captured by a cached closure
 * Files excluded from compilation are listed in a snapshot; the script fails if there is a drift
 * from the snapshot.
 * Run locally with `--update-snapshot` param to update the snapshot.
 * See `reactCompilerFrozenReads.ts` for why nothing else in the repository can catch any of them.
 *
 * Deliberately not a jest test: Nx would key a cached pass on `@trezor/suite`'s dependency graph,
 * and `REACT_COMPILER_FROZEN_READS_PATHS` reaches beyond it.
 */
(() => {
    const logLabel = 'React Compiler frozen form reads checked in';
    // eslint-disable-next-line no-console -- build tooling reports progress on the console
    console.time(logLabel);

    const isUpdatingSnapshot = process.argv.includes('--update-snapshot');

    const report = scanDirectories();
    const failures = evaluateFrozenReadReport(report);

    const snapshot = formatOptOutSnapshot(report.optOuts);

    if (isUpdatingSnapshot) {
        writeFileSync(snapshotPath, `${snapshot}\n`, 'utf-8');
        // eslint-disable-next-line no-console -- build tooling reports progress on the console
        console.log(`Wrote ${report.optOuts.length} line(s) to ${OPT_OUT_SNAPSHOT_FILE}.`);
    } else {
        failures.push(...evaluateOptOutSnapshot(readSnapshot(), snapshot));
    }

    // eslint-disable-next-line no-console -- build tooling reports progress on the console
    console.log(
        `Compiled ${report.compiled} of ${report.files} file(s) under ` +
            `${REACT_COMPILER_FROZEN_READS_PATHS.join(', ') || '<no wave enabled>'} and examined ` +
            `${report.guards} memo-cache guard(s). ${report.optOuts.length} file(s) are not fully ` +
            `compiled; ${OPT_OUT_SNAPSHOT_FILE} lists them.`,
    );

    // Advisory: some impure initializers are intentional, such as a ref value reset before use.
    // Keep these warnings advisory until the analysis can distinguish them from stale render values.
    report.impureCaches.forEach(({ file, line, column, global: name, owner }) =>
        console.warn(
            `Advisory ${file}:${line}:${column}  ${name} cached for the life of ` +
                `${owner ?? '<anonymous>'}.`,
        ),
    );

    // Advisory: these are compiled trees in name only. The opt-out is a side effect of a lint
    // suppression rather than a decision, so tidying the suppression away silently starts compiling
    // code nobody chose to compile.
    report.suppressedFiles.forEach(({ file, caches, cachesWithoutSuppressions }) =>
        console.warn(
            `Advisory ${file} is skipped by the compiler only because of a react-hooks ESLint ` +
                `suppression (${caches} memo cache(s) today, ${cachesWithoutSuppressions} without ` +
                `it). Either make the opt-out deliberate with 'use no memo', or fix the dependency ` +
                `array so the file can be compiled.`,
        ),
    );

    if (failures.length > 0) {
        failures.forEach(failure => console.error(`Error: ${failure}`));
        console.error(
            `\n${failures.length} problem(s) found. A green ESLint run and a green jest run cannot ` +
                `see any of them.`,
        );
        process.exit(1);
    }

    // eslint-disable-next-line no-console -- build tooling reports progress on the console
    console.timeEnd(logLabel);
})();
