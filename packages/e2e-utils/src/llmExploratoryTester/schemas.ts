import { z } from '@trezor/zod';

// Strip the top-level `$schema` which breaks Agent's attempt of JSON output.
const toJsonSchema = (schema: z.ZodType) => {
    const jsonSchema = z.toJSONSchema(schema);
    delete jsonSchema.$schema;

    return jsonSchema;
};

export const DEVICE_MODELS = ['T2T1', 'T3B1', 'T3T1', 'T3W1'] as const;

export const PlatformSchema = z.enum(['web', 'desktop']);

export const DeviceModelSchema = z.enum(DEVICE_MODELS);

const GithubItemSchema = z.object({
    number: z.number().int().positive(),
    title: z.string(),
    body: z.string(),
    url: z.string(),
});

export const PrContextSchema = z.object({
    platform: PlatformSchema.default('web'),
    prNumber: z.number().int().positive(),
    prUrl: z.string(),
    prTitle: z.string(),
    prBody: z.string(),
    prs: z.array(GithubItemSchema),
    issues: z.array(GithubItemSchema),
    deviceModel: DeviceModelSchema,
    suiteUrl: z.string(),
    contextImages: z.array(z.string()),
});

export const ScreenshotBasenameSchema = z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*\.png$/, 'expected a kebab-case PNG basename');

export const IssueSchema = z.object({
    id: z.string(),
    severity: z.enum(['critical', 'high', 'medium', 'low', 'info']),
    relevance: z
        .enum(['pr-related', 'unrelated', 'uncertain'])
        .describe('Relation to the PR changes. PR-related does not mean introduced by the PR.'),
    title: z.string().describe('Short noun phrase. No analysis.'),
    description: z.string().describe('One sentence of the defect. No root cause.'),
    reproSteps: z.array(z.string()).describe('3–8 short imperative steps. No commentary.'),
    screenshots: z.array(ScreenshotBasenameSchema).min(1),
});

export const TestResultSchema = z.object({
    result: z.enum(['pass', 'partial', 'fail', 'blocked']),
    summary: z
        .string()
        .describe(
            '1–2 sentences of what was tested (feature/flow + device). Not a walkthrough. On blocked, one short reason.',
        ),
    issues: z.array(IssueSchema),
    unfinished: z
        .array(z.string())
        .describe(
            'Areas attempted but not completed, each with its concrete blocker. Empty when everything was attempted.',
        ),
});

export type DeviceModel = z.infer<typeof DeviceModelSchema>;
export type PrContext = z.infer<typeof PrContextSchema>;
export type Issue = z.infer<typeof IssueSchema>;
export type TestResult = z.infer<typeof TestResultSchema>;

export const TestResultJsonSchema = toJsonSchema(TestResultSchema);
