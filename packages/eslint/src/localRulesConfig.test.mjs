import { ESLint } from 'eslint';
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { repoRoot } from './workspaceRoots.mjs';

// Like the lint runner, so the shared config also holds the type-aware blocks.
process.env.ESLINT_RULE_FILTER_ACTIVE = 'true';
const { eslint: sharedConfig } = await import('./index.mjs');

// The shared config is loaded from the workspace directory, as from a workspace `eslint.config.mjs`.
const getEnabledRules = async ({ workspace, filename }) => {
    const eslint = new ESLint({
        cwd: `${repoRoot}${workspace}`,
        overrideConfigFile: true,
        overrideConfig: sharedConfig,
    });
    const config = await eslint.calculateConfigForFile(`${repoRoot}${workspace}/${filename}`);

    return Object.entries(config.rules)
        .filter(([, [severity]]) => severity !== 0)
        .map(([ruleId]) => ruleId);
};

test('applies the root-scoped rules in a workspace with its own config', async () => {
    const enabledRules = await getEnabledRules({
        workspace: 'suite-common/wallet-core',
        filename: 'src/index.ts',
    });

    for (const ruleId of [
        'local-rules/no-package-deep-imports',
        'local-rules/analytics-event-name',
        'local-rules/no-suite-imports-in-suite-common',
        'local-rules/enforce-named-parameter-types',
        'local-rules/no-unused-intersection-members',
    ]) {
        assert.ok(enabledRules.includes(ruleId), ruleId);
    }
});
