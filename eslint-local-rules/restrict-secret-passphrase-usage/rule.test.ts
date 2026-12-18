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
        { code: "if (!process.env.E2E_TEST_MNEMONIC) { throw new Error('missing'); }" },
        { code: "process.env.E2E_TEST_MNEMONIC = 'home'; delete process.env.E2E_TEST_MNEMONIC;" },
        { code: 'if (process.env.PASSPHRASE) { run(); }' },
        { code: 'if (process.env.PASSPHRASE && process.env.PASSPHRASE_LIVE) { run(); }' },
        { code: "const ready = process.env.PASSPHRASE ? 'yes' : 'no';" },
        { code: "test.skip(!process.env.PASSPHRASE_LIVE, 'needs the live wallet');" },
        // Non-secret variables and typed-in throwaway passphrases are not the rule's concern.
        { code: 'await page.fill(process.env.BASE_URL);' },
        { code: "await dashboardPage.addHiddenWallet('abc', { entry: 'suite' });" },
        { code: 'const passphrase = process.env.OTHER_SECRET;' },
        // A variable holding the secret is checked at every use.
        {
            code: "const passphrase = process.env.PASSPHRASE; if (!passphrase) { throw new Error('missing'); } await dashboardPage.addHiddenWallet(passphrase);",
        },
        {
            code: 'const passphrase = process.env.PASSPHRASE!; await dashboardPage.addHiddenWallet(passphrase, { skipDiscovery: true });',
        },
        {
            code: 'const passphrase = process.env.TRADING_ACADEMIC_SEED_WALLET_PASSPHRASE; await onPassphrase.openPassphraseWallet(passphrase!);',
            options: [{ allowedMethod: 'openPassphraseWallet', typedEntry: 'app' }],
        },
        {
            code: "await onPassphrase.openPassphraseWallet('abc', { entry: 'app' });",
            options: [{ allowedMethod: 'openPassphraseWallet', typedEntry: 'app' }],
        },
    ],
    invalid: [
        {
            code: 'await dashboardPage.passphraseInput.fill(process.env.PASSPHRASE!);',
            errors: [
                {
                    messageId: 'notAllowed',
                    data: { name: 'PASSPHRASE', allowedMethod: 'addHiddenWallet' },
                },
            ],
        },
        {
            code: 'await device.type(process.env.PASSPHRASE_LIVE!);',
            errors: [
                {
                    messageId: 'notAllowed',
                    data: { name: 'PASSPHRASE_LIVE', allowedMethod: 'addHiddenWallet' },
                },
            ],
        },
        {
            code: 'const passphrase = process.env.PASSPHRASE!; await page.fill(passphrase);',
            errors: [
                {
                    messageId: 'notAllowed',
                    data: { name: 'PASSPHRASE', allowedMethod: 'addHiddenWallet' },
                },
            ],
        },
        {
            code: "const passphrase = process.env['PASSPHRASE']; await dashboardPage.addHiddenWallet(passphrase, { entry: 'suite' });",
            errors: [{ messageId: 'typedEntry' }],
        },
        {
            code: 'const passphrase = process.env.PASSPHRASE; await dashboardPage.addHiddenWallet(passphrase); log(passphrase);',
            errors: [{ messageId: 'notAllowed' }],
        },
        {
            code: 'await dashboardPage.addHiddenWallet(process.env.PASSPHRASE!);',
            options: [{ allowedMethod: 'openPassphraseWallet', typedEntry: 'app' }],
            errors: [{ messageId: 'notAllowed' }],
        },
        {
            code: "await onPassphrase.openPassphraseWallet(process.env.TRADING_ACADEMIC_SEED_WALLET_PASSPHRASE!, { entry: 'app' });",
            options: [{ allowedMethod: 'openPassphraseWallet', typedEntry: 'app' }],
            errors: [{ messageId: 'typedEntry' }],
        },
        {
            code: "const passphrase = process.env.PASSPHRASE ?? '';",
            errors: [{ messageId: 'notAllowed' }],
        },
        {
            code: 'let passphrase = process.env.PASSPHRASE; await dashboardPage.addHiddenWallet(passphrase);',
            errors: [{ messageId: 'notAllowed' }],
        },
        {
            code: 'export const passphrase = process.env.PASSPHRASE;',
            errors: [{ messageId: 'notAllowed' }],
        },
        {
            code: "await page.fill(process.env.PASSPHRASE += '');",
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
            errors: [{ messageId: 'typedEntry' }],
        },
        {
            code: "await dashboardPage.addHiddenWallet(process.env.PASSPHRASE!, { skipDiscovery: true, entry: 'suite' });",
            errors: [{ messageId: 'typedEntry' }],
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
        {
            code: 'const seed = process.env.E2E_TEST_MNEMONIC;',
            errors: [{ messageId: 'mnemonicNotAllowed', data: { name: 'E2E_TEST_MNEMONIC' } }],
        },
        {
            code: 'await TrezorUserEnvLink.setupEmu({ mnemonic: process.env.E2E_TEST_MNEMONIC });',
            errors: [{ messageId: 'mnemonicNotAllowed' }],
        },
    ],
});
