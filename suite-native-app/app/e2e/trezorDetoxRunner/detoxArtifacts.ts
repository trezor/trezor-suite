import { execFileSync } from 'child_process';
import ArtifactPathBuilder from 'detox/src/artifacts/utils/ArtifactPathBuilder';
import * as fs from 'fs';
import * as path from 'path';

import type { TestAttempts } from './testAttempts';

export const DETOX_ARTIFACTS_DIR = 'artifacts';

const REDACT_SCRIPT = path.resolve(__dirname, '../../../../scripts/ci/redact-test-env-logs.ts');

// Detox logs every typed text, so a secret typed in a test lands in the device log attached to Currents.
export const redactLogArtifacts = (rootDir: string): void => {
    execFileSync(process.execPath, [REDACT_SCRIPT, '--recursive', rootDir], {
        stdio: 'inherit',
        env: {
            ...process.env,
            TEST_ENV_LOG_PASSPHRASE: process.env.TRADING_ACADEMIC_SEED_WALLET_PASSPHRASE ?? '',
        },
    });
};

export type CurrentsArtifact = {
    path: string;
    type: 'video' | 'screenshot' | 'attachment';
    contentType: string;
    name: string;
};

const ARTIFACT_TYPES_BY_EXTENSION: Record<
    string,
    Pick<CurrentsArtifact, 'type' | 'contentType'>
> = {
    '.mp4': { type: 'video', contentType: 'video/mp4' },
    '.png': { type: 'screenshot', contentType: 'image/png' },
    '.log': { type: 'attachment', contentType: 'text/plain' },
};

export const listDetoxArtifactsRootDirs = (detoxConfiguration: string): string[] => {
    if (!fs.existsSync(DETOX_ARTIFACTS_DIR)) return [];

    return fs
        .readdirSync(DETOX_ARTIFACTS_DIR)
        .filter(dirName => dirName.startsWith(`${detoxConfiguration}.`))
        .map(dirName => path.join(DETOX_ARTIFACTS_DIR, dirName));
};

export const findNewDetoxArtifactsRootDir = (
    detoxConfiguration: string,
    previousRootDirs: string[],
): string | undefined =>
    listDetoxArtifactsRootDirs(detoxConfiguration)
        .filter(rootDir => !previousRootDirs.includes(rootDir))
        .toSorted()
        .at(-1);

type GetAttemptArtifactsParams = {
    rootDir: string;
    fullName: string;
    status: TestAttempts['status'];
    /** 1-based, the same counting Detox uses for the ` (n)` directory suffix of retried tests. */
    invocation: number;
};

export const getAttemptArtifacts = ({
    rootDir,
    fullName,
    status,
    invocation,
}: GetAttemptArtifactsParams): CurrentsArtifact[] => {
    const pathBuilder = new ArtifactPathBuilder({ rootDir });
    const testDir = path.dirname(
        pathBuilder.buildPathForTestArtifact('test.mp4', {
            fullName,
            status,
            invocations: invocation,
        }),
    );

    if (!fs.existsSync(testDir)) return [];

    return fs
        .readdirSync(testDir)
        .toSorted()
        .flatMap(fileName => {
            const artifactType = ARTIFACT_TYPES_BY_EXTENSION[path.extname(fileName)];
            if (!artifactType) return [];

            return [
                {
                    ...artifactType,
                    path: path.join(testDir, fileName),
                    name: `attempt ${invocation} ${fileName}`,
                },
            ];
        });
};
