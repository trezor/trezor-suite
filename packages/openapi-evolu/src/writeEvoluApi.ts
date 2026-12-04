import { readFile, writeFile } from 'node:fs/promises';
import { format, resolveConfig } from 'prettier';

import { type GenerateEvoluApiOptions, type OpenApiSpec, generateEvoluApi } from './generateEvoluApi';

export type WriteEvoluApiOptions = GenerateEvoluApiOptions & {
    /** URL or file path of the OpenAPI spec in JSON. */
    source: string;
    outputPath: string;
};

const readSpec = async (source: string): Promise<OpenApiSpec> =>
    /^https?:\/\//.test(source)
        ? (await fetch(source)).json()
        : JSON.parse(await readFile(source, 'utf8'));

export const writeEvoluApi = async ({ source, outputPath, ...options }: WriteEvoluApiOptions) => {
    const spec = await readSpec(source);
    const prettierConfig = await resolveConfig(outputPath);
    const code = await format(generateEvoluApi(spec, options), {
        ...prettierConfig,
        filepath: outputPath,
    });
    await writeFile(outputPath, code);
    console.log(`Generated ${outputPath} from ${source}`);
};
