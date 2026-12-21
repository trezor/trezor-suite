/* eslint-disable no-console */

// CI check without network: the pinned production config has a valid production signature,
// version and schema, and against the target branch its sequence did not drop and the same
// sequence kept its bytes. Also checks the stub.
//
//   yarn remote-config:verify [--base <git revision>]

import { execFileSync } from 'child_process';
import * as fs from 'fs-extra';
import { parseArgs } from 'util';

import { jwsPublicKeys } from '@trezor/env-utils';

import {
    PINNED_JWS_PATH,
    PINNED_JWS_REPO_PATH,
    STUB_JWS_PATH,
    TEST_SEQUENCE,
    assertNoRollback,
    verifyConfigJws,
    verifyProductionJws,
} from './remoteConfig';

const { values: args } = parseArgs({ options: { base: { type: 'string' } }, strict: true });

const readAtRevision = (revision: string, path: string) => {
    try {
        return execFileSync('git', ['show', `${revision}:${path}`], {
            encoding: 'utf-8',
            maxBuffer: 64 * 1024 * 1024,
            stdio: ['ignore', 'pipe', 'pipe'],
        });
    } catch (error) {
        if (/does not exist|exists on disk, but not in/.test(String(error.stderr))) return null;
        throw error;
    }
};

const pinnedJws = fs.readFileSync(PINNED_JWS_PATH, 'utf-8');
const pinned = verifyProductionJws(pinnedJws, PINNED_JWS_PATH);
console.log(`${PINNED_JWS_REPO_PATH}: valid, sequence ${pinned.sequence}.`);

if (args.base) {
    const previousJws = readAtRevision(args.base, PINNED_JWS_REPO_PATH);
    if (previousJws === null) {
        console.log(`${PINNED_JWS_REPO_PATH} does not exist on ${args.base}.`);
    } else {
        const previous = verifyConfigJws(
            previousJws,
            jwsPublicKeys.codesign,
            `${args.base}:${PINNED_JWS_REPO_PATH}`,
        );
        assertNoRollback({
            current: { jws: pinnedJws, sequence: pinned.sequence },
            previous: { jws: previousJws, sequence: previous.sequence },
            label: PINNED_JWS_REPO_PATH,
        });
        console.log(`Sequence ${previous.sequence} on ${args.base} → ${pinned.sequence}.`);
    }
}

const stub = verifyConfigJws(
    fs.readFileSync(STUB_JWS_PATH, 'utf-8'),
    jwsPublicKeys.dev,
    STUB_JWS_PATH,
);
if (stub.sequence !== TEST_SEQUENCE) {
    throw Error(`${STUB_JWS_PATH} must have sequence ${TEST_SEQUENCE}, not ${stub.sequence}.`);
}
console.log('Stub: valid, sequence 0.');
