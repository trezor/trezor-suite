import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { redactCrashDump } from './redact-crash-dumps';

const PASSPHRASE = 'synth-passphrase-příliš';
const MNEMONIC = 'synthwordone synthwordtwo synthwordthree synthwordfour';
const scriptPath = path.join(__dirname, 'redact-crash-dumps.ts');
const binary = (...parts: (string | Buffer)[]) =>
    Buffer.concat(parts.map(part => (typeof part === 'string' ? Buffer.from(part) : part)));
const nul = Buffer.from([0]);

describe('redactCrashDump', () => {
    it('overwrites a whole environment entry and keeps the size', () => {
        const dump = binary(nul, `E2E_TEST_MNEMONIC=${MNEMONIC}`, nul, 'PATH=/usr/bin', nul);

        const redacted = redactCrashDump(dump, [MNEMONIC]);

        expect(redacted).toHaveLength(dump.length);
        expect(redacted.toString('latin1')).toBe(
            binary(
                nul,
                'E2E_TEST_MNEMONIC=',
                'x'.repeat(MNEMONIC.length),
                nul,
                'PATH=/usr/bin',
                nul,
            ).toString('latin1'),
        );
    });

    it('overwrites fragments cut at any byte, in UTF-8 and UTF-16', () => {
        const head = MNEMONIC.slice(0, 20);
        const middle = MNEMONIC.slice(17, 40);
        const tail = PASSPHRASE.slice(9);
        const dump = binary(
            'aa',
            head,
            nul,
            middle,
            nul,
            Buffer.from(tail, 'utf8'),
            nul,
            Buffer.from(middle, 'utf16le'),
            nul,
            Buffer.from(PASSPHRASE.normalize('NFKD'), 'utf8'),
        );

        const redacted = redactCrashDump(dump, [PASSPHRASE, MNEMONIC]).toString('latin1');

        expect(redacted).toMatch(/^aax+\0x+\0x+\0x+\0x+$/);
    });

    it('keeps fragments shorter than eight characters and unrelated data', () => {
        const dump = binary('synthwo', nul, 'unrelated');

        expect(redactCrashDump(dump, [MNEMONIC]).equals(dump)).toBe(true);
    });

    it('overwrites a secret shorter than eight characters as a whole', () => {
        expect(redactCrashDump(binary('a=short;'), ['short']).toString()).toBe('a=xxxxx;');
    });
});

describe('redact-crash-dumps CLI', () => {
    let crashDir: string;

    beforeEach(() => {
        crashDir = fs.mkdtempSync(path.join(os.tmpdir(), 'crash-reports-'));
    });

    afterEach(() => {
        fs.rmSync(crashDir, { recursive: true, force: true });
    });

    it('redacts nested files and deletes compressed files and symlinks', () => {
        const dumpPath = path.join(crashDir, 'emu-crash.db', 'completed', 'report.dmp');
        const gzipPath = path.join(crashDir, 'emu-crash.db', 'attachments', 'log.gz');
        const linkPath = path.join(crashDir, 'link');
        fs.mkdirSync(path.dirname(dumpPath), { recursive: true });
        fs.mkdirSync(path.dirname(gzipPath), { recursive: true });
        fs.writeFileSync(dumpPath, binary('MDMP', nul, `E2E_TEST_PASSPHRASE=${PASSPHRASE}`, nul));
        fs.writeFileSync(gzipPath, Buffer.from([0x1f, 0x8b, 0x08, 0x00]));
        fs.symlinkSync('/etc/hostname', linkPath);

        const result = spawnSync(process.execPath, [scriptPath, crashDir], {
            encoding: 'utf8',
            env: { ...process.env, E2E_TEST_PASSPHRASE: PASSPHRASE, E2E_TEST_MNEMONIC: MNEMONIC },
        });

        expect(result.stderr).toBe('');
        expect(result.status).toBe(0);
        expect(fs.readFileSync(dumpPath).toString('latin1')).toBe(
            binary(
                'MDMP',
                nul,
                'E2E_TEST_PASSPHRASE=',
                'x'.repeat(Buffer.byteLength(PASSPHRASE)),
                nul,
            ).toString('latin1'),
        );
        expect(fs.existsSync(gzipPath)).toBe(false);
        expect(fs.existsSync(linkPath)).toBe(false);
    });
});
