import chalk from 'chalk';
import { minimatch } from 'minimatch';
import fs from 'node:fs';
import path from 'node:path';
import prettier from 'prettier';
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';

import { getPrettierConfig } from './utils/getPrettierConfig';
import { getWorkspacesList } from './utils/getWorkspacesList';

type ProjectReference = { path: string };

type TSConfig = { references?: ProjectReference[]; [key: string]: unknown };

type PlannedFile = {
    filePath: string;
    currentContent: string | null;
    currentReferences: ProjectReference[];
    nextContent: string;
    nextReferences: ProjectReference[];
};

type PlanFileParams = {
    filePath: string;
    defaultConfig: TSConfig | null;
    references: ProjectReference[];
};

type Plan = {
    files: PlannedFile[];
    errors: string[];
};

const rootPath = process.cwd();

// Paths are written to the tsconfigs with forward slashes, regardless of the OS.
const getRelativePath = (from: string, to: string) => path.relative(from, to).replaceAll('\\', '/');

const getDisplayPath = (filePath: string) => getRelativePath(rootPath, filePath);

const parseConfig = (content: string): TSConfig | null => {
    try {
        return JSON.parse(content);
    } catch {
        return null;
    }
};

const describeChange = ({
    currentContent,
    currentReferences,
    nextReferences,
}: PlannedFile): string => {
    if (currentContent === null) {
        return 'file is missing';
    }

    const currentPaths = currentReferences.map(reference => reference.path);
    const nextPaths = nextReferences.map(reference => reference.path);
    const missingPaths = nextPaths.filter(nextPath => !currentPaths.includes(nextPath));
    const extraPaths = currentPaths.filter(currentPath => !nextPaths.includes(currentPath));
    const changes = [
        ...missingPaths.map(missingPath => `missing reference ${missingPath}`),
        ...extraPaths.map(extraPath => `extra reference ${extraPath}`),
    ];

    return changes.length > 0 ? changes.join(', ') : 'order or formatting differs';
};

/**
 * Plans the tsconfig.json (and tsconfig.lib.json, if present) of every workspace so that their
 * project references match package.json#dependencies. The fix mode writes the planned files,
 * the test mode only reports those that differ, so both modes always agree.
 *
 * Example usage:
 *      yarn update-project-references --test
 *      yarn update-project-references --ignore "*\/firmware" --read-only "packages/utils"
 *
 * Workspaces matching --ignore or --read-only globs are skipped in both modes.
 */
(async () => {
    const argv = await yargs(hideBin(process.argv))
        .option('read-only', { type: 'string', array: true, default: [] })
        .option('ignore', { type: 'string', array: true, default: [] })
        .option('test', {
            type: 'boolean',
            default: false,
            describe: 'Report outdated files instead of writing them',
        })
        .strict()
        .parseAsync();

    const skippedGlobs = [...argv.ignore, ...argv.readOnly];
    const isTesting = argv.test;

    const prettierConfig = await getPrettierConfig();
    const serializeConfig = (config: TSConfig) =>
        prettier.format(JSON.stringify(config), prettierConfig);

    const plan: Plan = { files: [], errors: [] };

    const planFile = async ({ filePath, defaultConfig, references }: PlanFileParams) => {
        const currentContent = fs.existsSync(filePath)
            ? fs.readFileSync(filePath).toString()
            : null;

        const currentConfig = currentContent === null ? defaultConfig : parseConfig(currentContent);

        if (currentConfig === null) {
            if (currentContent !== null) {
                plan.errors.push(`Error while parsing file: ${getDisplayPath(filePath)}`);
            }

            return;
        }

        plan.files.push({
            filePath,
            currentContent,
            currentReferences: currentConfig.references ?? [],
            nextContent: await serializeConfig({ ...currentConfig, references }),
            nextReferences: references,
        });
    };

    const workspaces = Object.values(getWorkspacesList())
        .filter(workspace => workspace.location !== '.')
        .filter(workspace => !skippedGlobs.some(glob => minimatch(workspace.location, glob)))
        .toSorted((a, b) => a.location.localeCompare(b.location));

    // Planning is sequential, so that the files and errors are listed in a stable order.
    for (const workspace of workspaces) {
        const workspacePath = path.resolve(rootPath, workspace.location);
        const references: ProjectReference[] = [];

        Object.values(workspace.workspaceDependencies).forEach(dependencyLocation => {
            const relativeDependencyPath = getRelativePath(
                workspacePath,
                path.resolve(rootPath, dependencyLocation),
            );

            if (relativeDependencyPath) {
                references.push({ path: relativeDependencyPath });
            } else {
                console.warn(
                    chalk.yellow(
                        `${dependencyLocation} might be referencing itself in package.json#dependencies.`,
                    ),
                );
            }
        });

        // tsconfig.json must exist, so a missing one is planned from a default config.
        await planFile({
            filePath: path.resolve(workspacePath, 'tsconfig.json'),
            defaultConfig: {
                extends: getRelativePath(workspacePath, path.resolve(rootPath, 'tsconfig.json')),
                compilerOptions: { outDir: './libDev' },
                include: ['.'],
            },
            references,
        });

        // tsconfig.lib.json exists only in published packages, so a missing one is skipped.
        await planFile({
            filePath: path.resolve(workspacePath, 'tsconfig.lib.json'),
            defaultConfig: null,
            references: references.filter(
                // A reference to schema-utils results in incorrect imports from the
                // @sinclair/typebox library.
                reference => reference.path !== '../schema-utils',
            ),
        });
    }

    const outdatedFiles = plan.files.filter(file => file.currentContent !== file.nextContent);

    if (isTesting) {
        outdatedFiles.forEach(file => {
            console.error(chalk.red(`${getDisplayPath(file.filePath)}: ${describeChange(file)}`));
        });
    } else {
        outdatedFiles.forEach(file => {
            fs.writeFileSync(file.filePath, file.nextContent);
            console.log(`Updated ${getDisplayPath(file.filePath)}: ${describeChange(file)}`);
        });
    }

    plan.errors.forEach(error => console.error(chalk.bold.red(error)));

    if (isTesting && outdatedFiles.length > 0) {
        console.error(
            chalk.red(
                `TypeScript project references in ${outdatedFiles.length} file(s) are inconsistent with package.json#dependencies.`,
            ),
            chalk.red.bold(`Run "yarn update-project-references" to fix them.`),
        );
    }

    if (plan.errors.length > 0 || (isTesting && outdatedFiles.length > 0)) {
        process.exit(1);
    }
})();
