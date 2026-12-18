export type ProjectReference = { path: string };

export type TSConfig = { references?: ProjectReference[]; [key: string]: unknown };

export type PlannedFile = {
    filePath: string;
    currentContent: string | null;
    currentReferences: ProjectReference[];
    nextContent: string;
    nextReferences: ProjectReference[];
};

export type PlanTSConfigFileParams = {
    filePath: string;
    defaultConfig: TSConfig | null;
    references: ProjectReference[];
};

export type PlanTSConfigFileDeps = {
    existsSync: (filePath: string) => boolean;
    readFileSync: (filePath: string) => string;
    serializeConfig: (config: TSConfig) => Promise<string>;
};

export type TSConfigPlan = {
    files: PlannedFile[];
    unparsableFilePaths: string[];
};

const parseConfig = (content: string): TSConfig | null => {
    try {
        return JSON.parse(content);
    } catch {
        return null;
    }
};

/**
 * Plans the content of a tsconfig file with the given project references. A missing file is
 * planned from the default config, or skipped when there is none. Plans of several files are
 * combined by concatenating their lists.
 */
export const planTSConfigFile = async (
    { filePath, defaultConfig, references }: PlanTSConfigFileParams,
    { existsSync, readFileSync, serializeConfig }: PlanTSConfigFileDeps,
): Promise<TSConfigPlan> => {
    const currentContent = existsSync(filePath) ? readFileSync(filePath) : null;

    if (currentContent === null && defaultConfig === null) {
        return { files: [], unparsableFilePaths: [] };
    }

    const currentConfig = currentContent === null ? defaultConfig : parseConfig(currentContent);

    if (currentConfig === null) {
        return { files: [], unparsableFilePaths: [filePath] };
    }

    return {
        files: [
            {
                filePath,
                currentContent,
                currentReferences: currentConfig.references ?? [],
                nextContent: await serializeConfig({ ...currentConfig, references }),
                nextReferences: references,
            },
        ],
        unparsableFilePaths: [],
    };
};
