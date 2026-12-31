import { promises as fs, mkdtempSync } from 'fs';
import os from 'os';
import path from 'path';

import { lockDataDir, prepareDataDir, readOrCreateToken } from './dataDir';

const freshDir = () => mkdtempSync(path.join(os.tmpdir(), 'wardd-data-'));

describe('the data directory', () => {
    it('is created closed to other users, and refused when it is open to them', async () => {
        const dataDir = path.join(freshDir(), 'ward');
        await prepareDataDir(dataDir);

        expect((await fs.stat(dataDir)).mode & 0o777).toBe(0o700);

        await fs.chmod(dataDir, 0o755);
        await expect(prepareDataDir(dataDir)).rejects.toThrow('open to other users');
    });

    it('is refused when it is a symlink', async () => {
        const root = freshDir();
        const real = path.join(root, 'real');
        await fs.mkdir(real, { mode: 0o700 });
        const link = path.join(root, 'link');
        await fs.symlink(real, link);

        await expect(prepareDataDir(link)).rejects.toThrow('symlink');
    });
});

describe('the pairing token', () => {
    it('is made once, 32 random bytes in hex readable by this user only, and reused', async () => {
        const dataDir = freshDir();
        const token = await readOrCreateToken(dataDir);

        expect(token).toMatch(/^[0-9a-f]{64}$/);
        expect((await fs.stat(path.join(dataDir, 'token'))).mode & 0o777).toBe(0o600);
        expect(await readOrCreateToken(dataDir)).toBe(token);
        expect(await fs.readdir(dataDir)).toEqual(['token']);
    });

    it.each([
        ['an empty', ''],
        ['a short', 'abc'],
        ['a non-hex', 'z'.repeat(64)],
    ])('is refused when the file holds %s token', async (_what, content) => {
        const dataDir = freshDir();
        await fs.writeFile(path.join(dataDir, 'token'), content, { mode: 0o600 });

        await expect(readOrCreateToken(dataDir)).rejects.toThrow('32-byte hex token');
    });

    it('is refused from a file others can read', async () => {
        const tokenFile = path.join(freshDir(), 'token');
        await fs.writeFile(tokenFile, 'a'.repeat(64), { mode: 0o644 });

        await expect(readOrCreateToken(freshDir(), tokenFile)).rejects.toThrow(
            'open to other users',
        );
    });
});

describe('the data directory lock', () => {
    it('keeps a second wardd off the directory while the first runs, and is released', async () => {
        const dataDir = freshDir();
        const release = await lockDataDir(dataDir);

        await expect(lockDataDir(dataDir)).rejects.toThrow(`pid ${process.pid}`);

        await release();
        const again = await lockDataDir(dataDir);
        await again();
    });

    it('is taken over from a wardd that no longer runs', async () => {
        const dataDir = freshDir();
        // A pid above the kernel's limit belongs to no process.
        await fs.writeFile(path.join(dataDir, 'wardd.lock'), '4194305', { mode: 0o600 });

        const release = await lockDataDir(dataDir);

        expect(await fs.readFile(path.join(dataDir, 'wardd.lock'), 'utf8')).toBe(
            String(process.pid),
        );
        await release();
    });
});
