import { z } from '@trezor/zod';

const device = z.strictObject({
    hasFeatures: z.literal(true),
    firmware: z.string(),
    bootloader: z.string(),
    revision: z.string(),
    variant: z.string().optional(),
    model: z.string(),
    vendor: z.string().optional(),
    thpProperties: z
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
    device: z.union([device, z.strictObject({ hasFeatures: z.literal(false) })]).optional(),

    settings: z.strictObject({ tor: z.boolean(), enabledNetworks: z.array(z.string()) }),
    transports: z
        .array(z.strictObject({ type: z.string().optional(), version: z.string().optional() }))
        .optional(),
    countryCode: z.string().nullable(),
});

export const messagePreferencesSchema = z.strictObject({
    configSource: z.enum(['remote', 'local']),
    currentSequence: z.number().int().nonnegative(),
    signedConfig: z.string().optional(),
    dismissedMessages: z.record(
        z.string(),
        z.strictObject({
            banner: z.boolean(),
            modal: z.boolean(),
            feature: z.boolean(),
            context: z.boolean(),
        }),
    ),
});
