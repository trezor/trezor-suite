/**
 * @jest-environment node
 */
/* eslint-disable jest/no-standalone-expect -- Tests run inside wrappedIt which delegates to Jest's it. */
import { expect as jestExpect } from '@jest/globals';
import * as fs from 'node:fs';
import * as path from 'node:path';

import { TestAnnotationType, TestPriority, TestStream } from '@trezor/e2e-utils';

import { metadataFilePath, readMetadataForTest } from './metadataIO';
import { it, describe as wrappedDescribe } from './wrappedIt';

const createdMetadataFiles: string[] = [];

const recordMetadataFile = (fullName: string) => {
    createdMetadataFiles.push(metadataFilePath(__filename, fullName));
};

const getCurrentFullName = (): string => {
    const { currentTestName } = jestExpect.getState();

    if (!currentTestName) {
        throw new Error('Expected Jest currentTestName to be defined.');
    }

    return currentTestName;
};

const originalPublishFlag = process.env.PUBLISH_RESULTS_TO_GITHUB;
process.env.PUBLISH_RESULTS_TO_GITHUB = 'true';

describe('wrappedIt plain outer', () => {
    wrappedDescribe('wrapped inner', { stream: TestStream.Wallet }, () => {
        it('inherits stream inside plain outer describe', () => {
            const fullName = getCurrentFullName();
            recordMetadataFile(fullName);

            expect(readMetadataForTest(__filename, fullName)).toEqual([
                { type: TestAnnotationType.Stream, description: TestStream.Wallet },
            ]);
        });
    });
});

wrappedDescribe(
    'wrappedIt wrapped outer',
    { stream: TestStream.Growth, priority: TestPriority.Low },
    () => {
        describe('plain inner', () => {
            it(
                'overrides priority inside plain inner describe',
                { priority: TestPriority.High },
                () => {
                    const fullName = getCurrentFullName();
                    recordMetadataFile(fullName);

                    expect(readMetadataForTest(__filename, fullName)).toEqual([
                        { type: TestAnnotationType.Stream, description: TestStream.Growth },
                        { type: TestAnnotationType.Priority, description: TestPriority.High },
                    ]);
                },
            );
        });

        it.each([
            ['btc', 1],
            ['eth', 2],
        ])('supports tuple rows %p %O 100%%', (network: string, count: number) => {
            const fullName = getCurrentFullName();
            recordMetadataFile(fullName);

            expect(network.length).toBeGreaterThan(0);
            expect(count).toBeGreaterThan(0);
            expect(readMetadataForTest(__filename, fullName)).toEqual([
                { type: TestAnnotationType.Stream, description: TestStream.Growth },
                { type: TestAnnotationType.Priority, description: TestPriority.Low },
            ]);
        });

        it.each([{ asset: 'BTC' }, { asset: 'ETH' }])(
            'supports object rows $asset',
            { stream: TestStream.Trade },
            ({ asset }) => {
                const fullName = getCurrentFullName();
                recordMetadataFile(fullName);

                expect(['BTC', 'ETH']).toContain(asset);
                expect(readMetadataForTest(__filename, fullName)).toEqual([
                    { type: TestAnnotationType.Stream, description: TestStream.Trade },
                    { type: TestAnnotationType.Priority, description: TestPriority.Low },
                ]);
            },
        );

        it.each`
            coin     | amount
            ${'BTC'} | ${10}
        `('supports tagged template $coin $amount', ({ coin, amount }) => {
            const fullName = getCurrentFullName();
            recordMetadataFile(fullName);

            expect(coin).toBe('BTC');
            expect(amount).toBe(10);
            expect(readMetadataForTest(__filename, fullName)).toEqual([
                { type: TestAnnotationType.Stream, description: TestStream.Growth },
                { type: TestAnnotationType.Priority, description: TestPriority.Low },
            ]);
        });
    },
);

// Simulate Detox replacing global expect with an element matcher lacking getState.
const globalRecord = globalThis as Record<string, unknown>;
const originalGlobalExpect = globalRecord.expect;
globalRecord.expect = () => undefined;

try {
    describe('wrappedIt with Detox-like global expect', () => {
        it('writes metadata using @jest/globals expect', { stream: TestStream.Wallet }, () => {
            const fullName = getCurrentFullName();
            recordMetadataFile(fullName);

            expect(readMetadataForTest(__filename, fullName)).toEqual([
                { type: TestAnnotationType.Stream, description: TestStream.Wallet },
            ]);
        });
    });
} finally {
    globalRecord.expect = originalGlobalExpect;
}

delete process.env.PUBLISH_RESULTS_TO_GITHUB;

describe('wrappedIt validation and env gating', () => {
    const noopPublishTitle = 'skips writing metadata when publishing is disabled';
    const noopPublishFullName = `wrappedIt validation and env gating ${noopPublishTitle}`;

    it(noopPublishTitle, { stream: TestStream.Wallet }, () => {
        expect(fs.existsSync(metadataFilePath(__filename, noopPublishFullName))).toBe(false);
    });

    it('throws when metadata omits required stream', () => {
        expect(() => {
            it('missing stream', { priority: TestPriority.High }, () => undefined);
        }).toThrow('without a required "stream"');
    });
});

if (originalPublishFlag === undefined) {
    delete process.env.PUBLISH_RESULTS_TO_GITHUB;
} else {
    process.env.PUBLISH_RESULTS_TO_GITHUB = originalPublishFlag;
}

afterAll(() => {
    for (const file of createdMetadataFiles) {
        fs.rmSync(file, { force: true });
    }

    const firstFile = createdMetadataFiles[0];
    if (firstFile) {
        try {
            fs.rmdirSync(path.dirname(firstFile));
        } catch {
            // Keep .metadata if other tests created files in it.
        }
    }
});
