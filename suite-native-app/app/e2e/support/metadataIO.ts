import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';

import { TestDetailsAnnotation, TestMetadataInput, createTestAnnotation } from '@trezor/e2e-utils';

const METADATA_DIR = path.join(process.cwd(), '.metadata');
const safeKey = (testFilePath: string, testName: string): string =>
    crypto
        .createHash('sha256')
        .update(`${path.resolve(testFilePath)}::${testName}`)
        .digest('hex');

export const metadataFilePath = (testFilePath: string, testName: string) =>
    path.join(METADATA_DIR, `${safeKey(testFilePath, testName)}.json`);

function ensureMetadataDir() {
    if (!fs.existsSync(METADATA_DIR)) {
        fs.mkdirSync(METADATA_DIR, { recursive: true });
    }
}

export function writeMetadata(testFilePath: string, testName: string, metadata: TestMetadataInput) {
    if (process.env.PUBLISH_RESULTS_TO_GITHUB !== 'true') {
        return;
    }

    ensureMetadataDir();
    fs.writeFileSync(
        metadataFilePath(testFilePath, testName),
        JSON.stringify(createTestAnnotation(metadata), null, 2),
    );
}

export function readMetadataForTest(
    testFilePath: string,
    testName: string,
): TestDetailsAnnotation[] {
    try {
        const raw = fs.readFileSync(metadataFilePath(testFilePath, testName), 'utf-8');

        return JSON.parse(raw);
    } catch {
        return [];
    }
}
