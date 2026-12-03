import { type InferErrors, withChecks, z } from '@trezor/zod';

export type SuiteSyncServerTypeOption<T> = {
    label: T;
    value: SuiteSyncServerTypeSelectValue;
};

export type SuiteSyncServerTypeSelectValue = 'default' | 'custom';

export const SUITE_SYNC_SERVER_TYPE_OPTIONS_MAP: Record<
    SuiteSyncServerTypeSelectValue,
    { value: SuiteSyncServerTypeSelectValue }
> = {
    default: { value: 'default' },
    custom: { value: 'custom' },
};

export type ChangeServerModalFields = {
    server: SuiteSyncServerTypeSelectValue;
    customRelayUrl: string | null;
};

// The URL parser trims and percent-encodes whitespace, so a URL containing it is rejected beforehand
// instead of being stored as typed.
const httpUrlSchema = z.url({ protocol: /^https?$/ }).refine(value => !/\s/.test(value));

const customRelayUrlSchema = withChecks(z.string().nullable(), {
    required: (value): value is string => value !== null && value !== '',
    invalidUrl: value => value === null || httpUrlSchema.safeParse(value).success,
});

export type CustomRelayUrlError = InferErrors<typeof customRelayUrlSchema>;

export const changeSuiteSyncServerSchema = z.discriminatedUnion('server', [
    z.object({ server: z.literal('default'), customRelayUrl: z.string().nullable() }),
    z.object({ server: z.literal('custom'), customRelayUrl: customRelayUrlSchema }),
]);

export type ChangeSuiteSyncServerValues = z.output<typeof changeSuiteSyncServerSchema>;
