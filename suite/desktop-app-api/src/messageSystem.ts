import { z } from '@trezor/zod';

const device = z.strictObject({
    firmware: z.string(),
    bootloader: z.string(),
    revision: z.string(),
    variant: z.string().optional(),
    model: z.string().optional(),
    vendor: z.string().optional(),
    properties: z
        .strictObject({
            internal_model: z.string().optional(),
            model_variant: z.number().optional(),
            protocol_version_major: z.number(),
            protocol_version_minor: z.number(),
            pairing_methods: z.array(z.string()),
        })
        .optional(),
});
export const messageContextSchema = z.strictObject({
    device: device.optional(),
    inclusions: z.record(z.string(), z.number().int().min(0).max(99)).optional(),
    settings: z.strictObject({ tor: z.boolean(), enabledNetworks: z.array(z.string()) }),
    transports: z
        .array(z.strictObject({ type: z.string().optional(), version: z.string().optional() }))
        .optional(),
    countryCode: z.string().nullable(),
});

// Manual additions are separately checked against the message system schema in main.
export const messagePreferencesSchema = z.object({
    configSource: z.enum(['remote', 'local']).optional(),
    currentSequence: z.number().int().nonnegative().optional(),
    dismissedMessages: z
        .record(
            z.string(),
            z.strictObject({
                banner: z.boolean(),
                modal: z.boolean(),
                feature: z.boolean(),
                context: z.boolean(),
            }),
        )
        .optional(),
});
