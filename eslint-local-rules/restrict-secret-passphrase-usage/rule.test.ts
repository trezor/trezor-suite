import { RuleTester } from 'eslint';
import { parser } from 'typescript-eslint';

import { restrictSecretPassphraseUsageRule } from './rule';

const typescriptRuleTester = new RuleTester({
    languageOptions: {
        parser,
        parserOptions: { ecmaVersion: 2020, sourceType: 'module' },
    },
});

typescriptRuleTester.run('restrict-secret-passphrase-usage', restrictSecretPassphraseUsageRule, {
    valid: [
        { code: 'await dashboardPage.addHiddenWallet(process.env.PASSPHRASE!);' },
        { code: 'await dashboardPage.addHiddenWallet(process.env.PASSPHRASE_LIVE!);' },
        {
            code: 'await dashboardPage.addHiddenWallet(process.env.PASSPHRASE!, { skipDiscovery: true });',
        },
        {
            code: "await dashboardPage.addHiddenWallet(process.env.PASSPHRASE!, { entry: 'device' });",
        },
        {
            code: 'await dashboardPage.addHiddenWallet(process.env.LLM_EXPLORATORY_TESTER_PASSPHRASE!);',
        },
        { code: "if (!process.env.PASSPHRASE) { throw new Error('missing'); }" },
        { code: 'if (process.env.PASSPHRASE) { run(); }' },
        { code: 'if (process.env.PASSPHRASE && process.env.PASSPHRASE_LIVE) { run(); }' },
        { code: "const ready = process.env.PASSPHRASE ? 'yes' : 'no';" },
        { code: "test.skip(!process.env.PASSPHRASE_LIVE, 'needs the live wallet');" },
        // Non-secret variables and typed-in throwaway passphrases are not the rule's concern.
        { code: 'await page.fill(process.env.BASE_URL);' },
        { code: "await dashboardPage.addHiddenWallet('abc', { entry: 'suite' });" },
        { code: 'const passphrase = process.env.OTHER_SECRET;' },
    ],
    invalid: [
        {
            code: 'await dashboardPage.passphraseInput.fill(process.env.PASSPHRASE!);',
            errors: [{ messageId: 'notAllowed', data: { name: 'PASSPHRASE' } }],
        },
        {
            code: 'await device.type(process.env.PASSPHRASE_LIVE!);',
            errors: [{ messageId: 'notAllowed', data: { name: 'PASSPHRASE_LIVE' } }],
        },
        {
            code: 'const passphrase = process.env.PASSPHRASE!;',
            errors: [{ messageId: 'notAllowed' }],
        },
        {
            code: "const passphrase = process.env['PASSPHRASE'];",
            errors: [{ messageId: 'notAllowed' }],
        },
        {
            code: "const passphrase = process.env.PASSPHRASE ?? '';",
            errors: [{ messageId: 'notAllowed' }],
        },
        {
            code: 'await dashboardPage.addUnusedHiddenWallet(process.env.PASSPHRASE!);',
            errors: [{ messageId: 'notAllowed' }],
        },
        {
            code: 'await dashboardPage.addHiddenWallet(other, process.env.PASSPHRASE!);',
            errors: [{ messageId: 'notAllowed' }],
        },
        {
            code: "await dashboardPage.addHiddenWallet(process.env.PASSPHRASE!, { entry: 'suite' });",
            errors: [{ messageId: 'suiteEntry' }],
        },
        {
            code: "await dashboardPage.addHiddenWallet(process.env.PASSPHRASE!, { skipDiscovery: true, entry: 'suite' });",
            errors: [{ messageId: 'suiteEntry' }],
        },
        {
            code: 'await dashboardPage.addHiddenWallet(process.env.PASSPHRASE!, options);',
            errors: [{ messageId: 'optionsNotVisible' }],
        },
        {
            code: 'await dashboardPage.addHiddenWallet(process.env.PASSPHRASE!, { ...options });',
            errors: [{ messageId: 'optionsNotVisible' }],
        },
        {
            code: 'await dashboardPage.addHiddenWallet(process.env.PASSPHRASE!, { entry });',
            errors: [{ messageId: 'optionsNotVisible' }],
        },
    ],
});
