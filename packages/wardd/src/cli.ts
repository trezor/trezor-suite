/**
 * `wardd [--port N] [--token-file F] [--data-dir D]`: serve WARD entries on 127.0.0.1.
 *
 * The pairing token is read from `--token-file` (created with a fresh random token when absent,
 * readable by its owner only); clients prove it in the relay handshake.
 */
import { randomBytes } from 'crypto';
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

import { DEFAULT_PORT, startServer } from './server';

const arg = (name: string): string | undefined => {
    const i = process.argv.indexOf(`--${name}`);

    return i >= 0 ? process.argv[i + 1] : undefined;
};

const tokenFile = arg('token-file') ?? join(homedir(), '.wardd-token');
if (!existsSync(tokenFile)) {
    writeFileSync(tokenFile, randomBytes(32).toString('hex'));
    chmodSync(tokenFile, 0o600);
}
const token = readFileSync(tokenFile, 'utf8').trim();

startServer({
    token,
    port: Number(arg('port') ?? DEFAULT_PORT),
    dataDir: arg('data-dir'),
    log: line => process.stdout.write(`${new Date().toISOString()} ${line}\n`),
}).then(({ port }) => process.stdout.write(`wardd listening on 127.0.0.1:${port}\n`));
