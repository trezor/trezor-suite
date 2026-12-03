/* eslint-disable @typescript-eslint/no-restricted-imports -- Part of the one package that imports zod itself. */
import { type z } from 'zod';

declare const errors: unique symbol;

/** A schema that remembers, in its type only, the error codes its checks can report. */
export type Checked<TSchema extends z.ZodType, TError extends string> = TSchema & {
    readonly [errors]?: { readonly [Code in TError]: true };
};

/** The error codes a schema built by `withChecks` can report, for an exhaustive switch. */
export type InferErrors<TSchema> = TSchema extends {
    readonly [errors]?: infer TErrors;
}
    ? keyof NonNullable<TErrors> & string
    : never;

/** The error codes any field of an object schema's shape can report. */
export type InferShapeErrors<TShape extends Record<string, z.ZodType>> = {
    [Field in keyof TShape]: InferErrors<TShape[Field]>;
}[keyof TShape];

// A check that is a type guard narrows the output to its type. Each check's output becomes a function
// parameter so that inferring from their union intersects whole outputs, never the members of a union one.
type NarrowedOutput<TChecks, TOutput> = {
    [Code in keyof TChecks]: (
        value: TChecks[Code] extends (value: any) => value is infer TNarrowed ? TNarrowed : TOutput,
    ) => void;
}[keyof TChecks] extends (value: infer TIntersection) => void
    ? TIntersection
    : never;

/**
 * Adds a check per error code; a failing check reports its code as the issue message, so the
 * codes come back from the form library as the field's error. Every check runs, in the order given.
 */
export const withChecks = <
    TSchema extends z.ZodType,
    TChecks extends Record<string, (value: z.output<TSchema>) => boolean>,
>(
    schema: TSchema,
    checks: TChecks,
) =>
    Object.entries(checks).reduce<z.ZodType>(
        (checked, [code, isValid]) =>
            // Refining keeps the schema's output, which is what the checks were typed against.
            checked.refine(value => isValid(value as z.output<TSchema>), { message: code }),
        schema,
    ) as Checked<
        z.ZodType<NarrowedOutput<TChecks, z.output<TSchema>>, z.input<TSchema>>,
        keyof TChecks & string
    >;
