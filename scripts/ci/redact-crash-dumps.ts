// The Android emulator inherits the test step environment, wallet credentials included. Its
// Crashpad minidumps hold thread stacks and memory windows around pointers, so a credential can
// appear whole or cut at any byte. Every fragment of at least FRAGMENT_LENGTH characters is
// overwritten with the same number of bytes, which keeps the minidump offsets valid.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FRAGMENT_LENGTH = 8;
const REDACTION_BYTE = 'x'.charCodeAt(0);
// Byte matching cannot see into compressed data, so such files are deleted instead.
const COMPRESSED_MAGIC_NUMBERS = [
    Buffer.from([0x1f, 0x8b]), // gzip
    Buffer.from([0x28, 0xb5, 0x2f, 0xfd]), // zstd
    Buffer.from([0xfd, 0x37, 0x7a, 0x58, 0x5a]), // xz
    Buffer.from('PK\x03\x04', 'latin1'), // zip
    Buffer.from('BZh', 'latin1'), // bzip2
];

const getFragments = (secret: string): Buffer[] =>
    [...new Set([secret, secret.normalize('NFKD')])].flatMap(value =>
        (['utf8', 'utf16le'] as const).flatMap(encoding => {
            const bytes = Buffer.from(value, encoding);
            const unit = encoding === 'utf16le' ? 2 : 1;
            const length = Math.min(FRAGMENT_LENGTH * unit, bytes.length);

            return Array.from({ length: (bytes.length - length) / unit + 1 }, (_, index) =>
                bytes.subarray(index * unit, index * unit + length),
            );
        }),
    );

export const redactCrashDump = (data: Buffer, secrets: readonly string[]): Buffer => {
    const fragments = secrets.filter(Boolean).flatMap(getFragments);
    // Mark first and overwrite afterwards, so an overwritten fragment cannot hide an overlapping one.
    const marked = new Uint8Array(data.length);
    for (const fragment of fragments) {
        for (let at = data.indexOf(fragment); at !== -1; at = data.indexOf(fragment, at + 1)) {
            marked.fill(1, at, at + fragment.length);
        }
    }

    const redacted = Buffer.from(data);
    marked.forEach((isSecret, index) => {
        if (isSecret) redacted[index] = REDACTION_BYTE;
    });

    return redacted;
};

const getSecretsFromEnv = (): string[] => [
    process.env.E2E_TEST_PASSPHRASE ?? '',
    process.env.E2E_TEST_PASSPHRASE_LIVE ?? '',
    process.env.E2E_TEST_MNEMONIC ?? '',
];

const redactCrashDumps = (rootDir: string): void => {
    const secrets = getSecretsFromEnv();

    for (const entry of fs.readdirSync(rootDir, { withFileTypes: true, recursive: true })) {
        const filePath = path.join(entry.parentPath, entry.name);
        if (entry.isSymbolicLink()) {
            fs.rmSync(filePath);
        } else if (entry.isFile()) {
            const data = fs.readFileSync(filePath);
            if (
                COMPRESSED_MAGIC_NUMBERS.some(magic => data.subarray(0, magic.length).equals(magic))
            ) {
                fs.rmSync(filePath);
            } else {
                fs.writeFileSync(filePath, redactCrashDump(data, secrets));
            }
        }
    }
};

// Resolve symlinks on both sides so CLI detection cannot silently skip redaction.
if (
    process.argv[1] &&
    fs.realpathSync(fileURLToPath(import.meta.url)) === fs.realpathSync(process.argv[1])
) {
    const [rootDir] = process.argv.slice(2);
    if (!rootDir) {
        throw new Error('Usage: node ./scripts/ci/redact-crash-dumps.ts <crashReportsDir>');
    }
    redactCrashDumps(rootDir);
}
