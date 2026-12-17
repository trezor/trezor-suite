import { config as loadDotenv } from 'dotenv';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

import { readJson } from '@trezor/node-utils';

import { error, log } from '../logger';
import { registerHarnessBrowserCleanup, stopHarnessBrowser } from './browserState';
import { BROWSER_DIR, CONTEXT_FILE, REPO_ROOT, TEST_RESULT_FILE, writeJson } from './paths';
import { runOpencode } from './runOpencode';
import { type PrContext, PrContextSchema } from './schemas';

const DEFAULT_BUDGET_USD = 4;
const DEFAULT_TIMEOUT_MIN = 120;

function buildPrContextPrompt(context: PrContext): string {
    const brief = {
        platform: context.platform,
        prs: context.prs,
        issues: context.issues,
        deviceModel: context.deviceModel,
        contextImages: context.contextImages,
    };

    return ['## PR Context\n\n```json\n', JSON.stringify(brief, null, 2), '\n```\n'].join('');
}

async function main(): Promise<void> {
    loadDotenv({ path: join(REPO_ROOT, 'packages/e2e-utils/.env'), quiet: true });
    for (const key of Object.keys(process.env)) {
        if (/MNEMONIC|PASSPHRASE/.test(key)) delete process.env[key];
    }
    registerHarnessBrowserCleanup();
    try {
        const budgetUsd = Number(
            process.env.LLM_EXPLORATORY_TESTER_BUDGET_USD ?? DEFAULT_BUDGET_USD,
        );
        const timeoutMs =
            Number(process.env.LLM_EXPLORATORY_TESTER_TIMEOUT_MIN ?? DEFAULT_TIMEOUT_MIN) * 60_000;
        if (!Number.isFinite(budgetUsd) || !Number.isFinite(timeoutMs)) {
            throw new Error(
                'LLM_EXPLORATORY_TESTER_BUDGET_USD and TIMEOUT_MIN must be finite numbers',
            );
        }

        const context = PrContextSchema.parse(readJson(CONTEXT_FILE));
        mkdirSync(BROWSER_DIR, { recursive: true });

        log(`━━━ LLM Exploratory Tester — PR #${context.prNumber} ━━━`);
        log(`Platform: ${context.platform}`);
        log(`Suite: ${context.platform === 'desktop' ? 'local Electron build' : context.suiteUrl}`);
        log(`Model: ${context.deviceModel}`);
        log(`Agent: budget $${budgetUsd} · timeout ${timeoutMs / 60_000}min`);

        const prompt = buildPrContextPrompt(context);
        log('─── Agent prompt ───');
        log(prompt);
        log('─── End prompt ───');

        const testResult = await runOpencode({ prompt, timeoutMs, maxBudgetUsd: budgetUsd });

        writeJson(TEST_RESULT_FILE, testResult);
        log(`Result: ${testResult.result} — ${testResult.summary}`);
        log('Agent done.');

        if (testResult.result === 'fail') {
            process.exitCode = 1;
        }
    } finally {
        await stopHarnessBrowser();
    }
}

main().catch(e => {
    const message = e instanceof Error ? e.message : String(e);
    error(`run failed: ${message}`);
    writeJson(TEST_RESULT_FILE, {
        result: 'blocked',
        summary: `Harness error: ${message}`,
        issues: [],
        unfinished: [],
    });
    process.exitCode = 1;
});
