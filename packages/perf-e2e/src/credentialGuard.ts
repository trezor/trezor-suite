/**
 * CI hands e2e runs wallet credentials (passphrases, mnemonics) through the environment, and the
 * performance outputs leave the runner: S3 is public, Currents and the pull request are not ours to
 * clean up. Every writer checks its output here first and drops it on a match.
 */
const CREDENTIAL_NAME = /PASSPHRASE|MNEMONIC/i;

// Screenshots in a Lighthouse flow are megabytes of base64, which holds any short value by chance.
const BASE64_PAYLOAD = /;base64,[A-Za-z0-9+/=]+/g;

const HTML_ENTITIES: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
};

// Serializers disagree on the apostrophe: some leave it, others pick one of three entities.
const escapeHtml = (value: string, apostrophe: string) =>
    value.replace(/[&<>"']/g, character =>
        character === "'" ? apostrophe : (HTML_ENTITIES[character] ?? character),
    );

const toJsonContent = (value: string) => JSON.stringify(value).slice(1, -1);

// The forms a value takes once JSON, a URL or an HTML report has serialized it.
const encodedForms = (value: string): string[] => {
    const urlEncoded = encodeURIComponent(value);
    const htmlForms = ['&#39;', '&#039;', '&#x27;', "'"].map(apostrophe =>
        escapeHtml(value, apostrophe),
    );
    const serialized = [
        toJsonContent(value),
        urlEncoded,
        urlEncoded.replace(/%20/g, '+'),
        // Form encoding also escapes the ' ( ) ! ~ that encodeURIComponent leaves as they are.
        new URLSearchParams({ v: value }).toString().slice('v='.length),
    ];

    return [
        ...new Set([
            value,
            ...serialized,
            ...htmlForms,
            // A form embedded once more in JSON, e.g. an HTML attribute or a URL inside a JSON string.
            ...[...serialized, ...htmlForms].map(toJsonContent),
        ]),
    ];
};

/** The name of the credential variable whose value `text` contains, if any. Never the value. */
export const findLeakedCredential = (
    text: string,
    env: Record<string, string | undefined> = process.env,
): string | undefined => {
    const checkedText = text.replace(BASE64_PAYLOAD, ';base64,');

    return Object.entries(env).find(
        ([name, value]) =>
            CREDENTIAL_NAME.test(name) &&
            !!value &&
            encodedForms(value).some(form => checkedText.includes(form)),
    )?.[0];
};

/** A `::warning` that names the variable and what was dropped, never the value. */
export const formatCredentialWarning = (variable: string, dropped: string): string =>
    `::warning title=Performance output dropped::${dropped} contained the value of ${variable} and was not written.`;
