import { PlanTSConfigFileDeps, TSConfig, planTSConfigFile } from './planTSConfigFile';

const filePath = '/repo/packages/foo/tsconfig.json';
const references = [{ path: '../bar' }];

const getDeps = (files: Record<string, string>): PlanTSConfigFileDeps => ({
    existsSync: path => path in files,
    readFileSync: path => files[path] ?? '',
    serializeConfig: config => Promise.resolve(JSON.stringify(config)),
});

describe(planTSConfigFile.name, () => {
    it('replaces outdated references and keeps the rest of the config in place', async () => {
        const currentContent = JSON.stringify({
            extends: '../../tsconfig.json',
            references: [{ path: '../baz' }],
            include: ['.'],
        });

        const result = await planTSConfigFile(
            { filePath, defaultConfig: null, references },
            getDeps({ [filePath]: currentContent }),
        );

        expect(result).toEqual({
            files: [
                {
                    filePath,
                    currentContent,
                    currentReferences: [{ path: '../baz' }],
                    nextContent: JSON.stringify({
                        extends: '../../tsconfig.json',
                        references,
                        include: ['.'],
                    }),
                    nextReferences: references,
                },
            ],
            unparsableFilePaths: [],
        });
    });

    it('plans unchanged content for an up-to-date file', async () => {
        const currentContent = JSON.stringify({ include: ['.'], references });

        const result = await planTSConfigFile(
            { filePath, defaultConfig: null, references },
            getDeps({ [filePath]: currentContent }),
        );

        expect(result.files).toEqual([expect.objectContaining({ nextContent: currentContent })]);
    });

    it('plans a missing file from the default config', async () => {
        const defaultConfig: TSConfig = { include: ['.'] };

        const result = await planTSConfigFile({ filePath, defaultConfig, references }, getDeps({}));

        expect(result.files).toEqual([
            expect.objectContaining({
                currentContent: null,
                nextContent: JSON.stringify({ include: ['.'], references }),
            }),
        ]);
    });

    it('skips a missing file without a default config', async () => {
        const result = await planTSConfigFile(
            { filePath, defaultConfig: null, references },
            getDeps({}),
        );

        expect(result).toEqual({ files: [], unparsableFilePaths: [] });
    });

    it('reports an unparsable file', async () => {
        const result = await planTSConfigFile(
            { filePath, defaultConfig: { include: ['.'] }, references },
            getDeps({ [filePath]: '{ broken' }),
        );

        expect(result).toEqual({ files: [], unparsableFilePaths: [filePath] });
    });
});
