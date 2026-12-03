/**
 * CI hands e2e runs wallet credentials (passphrases, mnemonics) through the environment, and the
 * performance outputs leave the runner: S3 is public, Currents and the pull request are not ours to
 * clean up. Every writer checks its output here first and drops it on a match.
 */
const CREDENTIAL_NAME = /PASSPHRASE|MNEMONIC/i;

const HTML_ENTITIES: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
};

// The forms a value takes once JSON, a URL or an HTML report has serialized it.
const encodedForms = (value: string): string[] => [
    value,
    JSON.stringify(value).slice(1, -1),
    encodeURIComponent(value),
    value.replace(/[&<>"']/g, character => HTML_ENTITIES[character] ?? character),
];

/** The name of the credential variable whose value `text` contains, if any. Never the value. */
export const findLeakedCredential = (
    text: string,
    env: Record<string, string | undefined> = process.env,
): string | undefined =>
    Object.entries(env).find(
        ([name, value]) =>
            CREDENTIAL_NAME.test(name) &&
            !!value &&
            encodedForms(value).some(form => text.includes(form)),
    )?.[0];

/** A `::warning` that names the variable and what was dropped, never the value. */
export const formatCredentialWarning = (variable: string, dropped: string): string =>
    `::warning title=Performance output dropped::${dropped} contained the value of ${variable} and was not written.`;
