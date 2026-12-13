/**
 * The files wardd keeps in its data directory that guard everything else: the pairing token, and
 * the lock that keeps a second wardd off the same files.
 */
import { randomBytes } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';

const TOKEN_HEX = /^[0-9a-f]{64}$/i;

const isPosix = process.platform !== 'win32';

/** A user's own directory or file: no symlink, owned by this user, closed to everyone else. */
const checkPrivate = async (target: string, kind: 'directory' | 'file') => {
    const stat = await fs.lstat(target);
    if (stat.isSymbolicLink()) throw new Error(`${target} is a symlink; use the ${kind} itself`);
    if (kind === 'directory' ? !stat.isDirectory() : !stat.isFile()) {
        throw new Error(`${target} is not a ${kind}`);
    }
    if (!isPosix) return;
    if (stat.uid !== process.getuid?.()) throw new Error(`${target} belongs to another user`);
    if (stat.mode & 0o077) {
        throw new Error(
            `${target} is open to other users (mode ${(stat.mode & 0o777).toString(8)}); ` +
                `chmod ${kind === 'directory' ? '700' : '600'} it`,
        );
    }
};

/** Creates the data directory if needed, and refuses one others can read or write. */
export const prepareDataDir = async (dataDir: string) => {
    await fs.mkdir(dataDir, { recursive: true, mode: 0o700 });
    await checkPrivate(dataDir, 'directory');
};

const readToken = async (file: string) => {
    await checkPrivate(file, 'file');
    const token = (await fs.readFile(file, 'utf8')).trim();
    if (!TOKEN_HEX.test(token)) {
        throw new Error(`${file} does not hold a 32-byte hex token; remove it to make a new one`);
    }

    return token;
};

/**
 * The pairing token: from `tokenFile`, or `<dataDir>/token`, made on first start. Either must be
 * 32 random bytes in hex, readable by this user only. A new one is written whole into a file of
 * its own and then moved into place, so a crash never leaves an empty token behind.
 */
export const readOrCreateToken = async (dataDir: string, tokenFile?: string) => {
    if (tokenFile) return readToken(tokenFile);
    const file = path.join(dataDir, 'token');
    const exists = await fs.lstat(file).then(
        () => true,
        () => false,
    );
    if (exists) return readToken(file);
    const fresh = `${file}.${process.pid}.new`;
    await fs.writeFile(fresh, randomBytes(32).toString('hex'), { mode: 0o600, flag: 'wx' });
    await fs.rename(fresh, file);

    return readToken(file);
};

const isRunning = (pid: number) => {
    try {
        process.kill(pid, 0);

        return true;
    } catch (e) {
        // EPERM: it runs, as another user.
        return (e as NodeJS.ErrnoException).code === 'EPERM';
    }
};

/**
 * Takes `<dataDir>/wardd.lock` for this process, so two wardd never open the same SQLite files:
 * a second writer makes SQLite refuse (or worse) and Evolu's clocks disagree. A lock whose process
 * no longer runs is taken over. Returns its release.
 */
export const lockDataDir = async (dataDir: string): Promise<() => Promise<void>> => {
    const file = path.join(dataDir, 'wardd.lock');
    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            await fs.writeFile(file, String(process.pid), { mode: 0o600, flag: 'wx' });

            return () => fs.unlink(file).catch(() => {});
        } catch (e) {
            if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
            const holder = Number((await fs.readFile(file, 'utf8').catch(() => '')).trim());
            if (Number.isSafeInteger(holder) && holder > 0 && isRunning(holder)) {
                throw new Error(`another wardd (pid ${holder}) uses ${dataDir}`, { cause: e });
            }
            await fs.unlink(file).catch(() => {});
        }
    }
    throw new Error(`cannot take ${file}`);
};
