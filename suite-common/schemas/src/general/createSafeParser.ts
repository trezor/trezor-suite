import type { z } from '@trezor/zod';

/** Returns the value the schema parses, or undefined when it does not match. */
export const createSafeParser =
    <TSchema extends z.ZodType>(schema: TSchema) =>
    (value: unknown): z.output<TSchema> | undefined => {
        const result = schema.safeParse(value);

        return result.success ? result.data : undefined;
    };
