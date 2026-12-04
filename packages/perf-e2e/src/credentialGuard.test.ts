import { findLeakedCredential, formatCredentialWarning } from './credentialGuard';

const PASSPHRASE = 'hidden "wallet" & <co>';

describe('findLeakedCredential', () => {
    it.each([
        ['as is', PASSPHRASE],
        ['JSON-encoded', JSON.stringify({ value: PASSPHRASE })],
        ['URL-encoded', `https://example.com/?q=${encodeURIComponent(PASSPHRASE)}`],
        ['HTML-escaped', '<input value="hidden &quot;wallet&quot; &amp; &lt;co&gt;">'],
    ])('names the variable whose value the text holds %s', (_, text) => {
        expect(findLeakedCredential(text, { E2E_PASSPHRASE: PASSPHRASE })).toBe('E2E_PASSPHRASE');
    });

    it('checks every variable named as a passphrase or a mnemonic', () => {
        const env = { PASSPHRASE_LIVE: 'live-one', TEST_ENV_LOG_MNEMONIC: 'all all all' };

        expect(findLeakedCredential('… live-one …', env)).toBe('PASSPHRASE_LIVE');
        expect(findLeakedCredential('… all all all …', env)).toBe('TEST_ENV_LOG_MNEMONIC');
    });

    it('ignores other variables and unset or empty credentials', () => {
        const env = { GITHUB_SHA: 'abc123', PASSPHRASE: '', PASSPHRASE_LIVE: undefined };

        expect(findLeakedCredential('commit abc123', env)).toBeUndefined();
    });
});

describe('formatCredentialWarning', () => {
    it('names the variable and what was dropped, never the value', () => {
        const warning = formatCredentialWarning('E2E_PASSPHRASE', 'perf-history-1.json');

        expect(warning).toMatch(/^::warning /);
        expect(warning).toContain('E2E_PASSPHRASE');
        expect(warning).toContain('perf-history-1.json');
        expect(warning).not.toContain(PASSPHRASE);
    });
});
