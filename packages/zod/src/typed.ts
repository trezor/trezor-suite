/* eslint-disable @typescript-eslint/no-restricted-imports -- Part of the one package that imports zod itself. */
import { z } from 'zod';

/** An error a typed schema reports: the code of the failed rule together with the rule's parameters. */
export type TypedError<TCode extends string, TParams extends object = Record<never, never>> = {
    readonly code: TCode;
} & Readonly<TParams>;

/** The error a form library reports for a field, such as react-hook-form's `FieldError`. */
type ReportedError = { readonly message?: string };

type Typed<TOutput, TInput, TError> = {
    readonly schema: z.ZodType<TOutput, TInput>;
    /** Reads the error a form library reported for this schema back as its typed error. */
    readonly readError: (error: ReportedError) => TError;
};

/** The typed errors a schema built by `typed` can report, for an exhaustive switch over their codes. */
export type InferTypedError<TTyped> = TTyped extends Typed<any, any, infer TError> ? TError : never;

export type TypedString<TOutput extends string, TError> = Typed<TOutput, string, TError> & {
    readonly min: <const TMin extends number, const TCode extends string>(
        min: TMin,
        code: TCode,
    ) => TypedString<TOutput, TError | TypedError<TCode, { min: TMin }>>;
    readonly max: <const TMax extends number, const TCode extends string>(
        max: TMax,
        code: TCode,
    ) => TypedString<TOutput, TError | TypedError<TCode, { max: TMax }>>;
    readonly regex: <const TCode extends string>(
        pattern: RegExp,
        code: TCode,
    ) => TypedString<TOutput, TError | TypedError<TCode>>;
    readonly check: {
        <const TCode extends string, TNarrowed extends TOutput>(
            code: TCode,
            isValid: (value: TOutput) => value is TNarrowed,
        ): TypedString<TNarrowed, TError | TypedError<TCode>>;
        <const TCode extends string>(
            code: TCode,
            isValid: (value: TOutput) => boolean,
        ): TypedString<TOutput, TError | TypedError<TCode>>;
    };
};

export type TypedSchema<TOutput, TInput, TError> = Typed<TOutput, TInput, TError> & {
    readonly check: {
        <const TCode extends string, TNarrowed extends TOutput>(
            code: TCode,
            isValid: (value: TOutput) => value is TNarrowed,
        ): TypedSchema<TNarrowed, TInput, TError | TypedError<TCode>>;
        <const TCode extends string>(
            code: TCode,
            isValid: (value: TOutput) => boolean,
        ): TypedSchema<TOutput, TInput, TError | TypedError<TCode>>;
    };
};

type Shape = Record<string, Typed<any, any, any>>;

type ShapeOutput<TShape extends Shape> = {
    [Field in keyof TShape]: TShape[Field] extends Typed<infer TOutput, any, any> ? TOutput : never;
};

type ShapeInput<TShape extends Shape> = {
    [Field in keyof TShape]: TShape[Field] extends Typed<any, infer TInput, any> ? TInput : never;
};

/** An object schema whose fields keep their own typed errors; its own checks report on the object. */
export type TypedObject<TShape extends Shape, TOutput, TError> = Typed<
    TOutput,
    ShapeInput<TShape>,
    TError
> & {
    readonly fields: TShape;
    readonly check: {
        <const TCode extends string, TNarrowed extends TOutput>(
            code: TCode,
            isValid: (value: TOutput) => value is TNarrowed,
        ): TypedObject<TShape, TNarrowed, TError | TypedError<TCode>>;
        <const TCode extends string>(
            code: TCode,
            isValid: (value: TOutput) => boolean,
        ): TypedObject<TShape, TOutput, TError | TypedError<TCode>>;
    };
};

/** The parameters of each rule, by its code; a reported message is a code only when it is a key here. */
type Rules = ReadonlyMap<string, object>;

const createReadError =
    (rules: Rules) =>
    (error: ReportedError): any => {
        const params = error.message === undefined ? undefined : rules.get(error.message);
        if (params === undefined) {
            // Only the base schema reports a message that is not a code, which the form's own value types rule out.
            throw new Error(
                `The schema reported "${error.message}", which is not one of its codes.`,
            );
        }

        return { code: error.message, ...params };
    };

const addRule = (rules: Rules, code: string, params: object = {}): Rules =>
    new Map(rules).set(code, params);

const createString = (schema: z.ZodString, rules: Rules): TypedString<any, any> => ({
    schema,
    readError: createReadError(rules),
    min: (min, code) =>
        createString(schema.min(min, { error: code }), addRule(rules, code, { min })),
    max: (max, code) =>
        createString(schema.max(max, { error: code }), addRule(rules, code, { max })),
    regex: (pattern, code) =>
        createString(schema.regex(pattern, { error: code }), addRule(rules, code)),
    check: (code: string, isValid: (value: string) => boolean) =>
        createString(schema.refine(isValid, { error: code }), addRule(rules, code)),
});

const createSchema = (schema: z.ZodType, rules: Rules): TypedSchema<any, any, any> => ({
    schema,
    readError: createReadError(rules),
    check: (code: string, isValid: (value: unknown) => boolean) =>
        createSchema(schema.refine(isValid, { error: code }), addRule(rules, code)),
});

const createObject = (
    fields: Shape,
    schema: z.ZodType<any, any>,
    rules: Rules,
): TypedObject<any, any, any> => ({
    fields,
    schema,
    readError: createReadError(rules),
    check: (code: string, isValid: (value: unknown) => boolean) =>
        createObject(fields, schema.refine(isValid, { error: code }), addRule(rules, code)),
});

/**
 * Schemas whose errors are typed: every rule names its code, and the code with the rule's parameters is
 * the error `readError` gives back for an exhaustive switch.
 */
// The factories build untyped schemas; a new schema reports no codes yet.
export const typed = {
    string: () => createString(z.string(), new Map()) as TypedString<string, never>,
    /** Any zod schema that reports no codes of its own, so it should not fail for a form's values. */
    of: <TSchema extends z.ZodType>(schema: TSchema) =>
        createSchema(schema, new Map()) as TypedSchema<z.output<TSchema>, z.input<TSchema>, never>,
    object: <TShape extends Shape>(fields: TShape) =>
        createObject(
            fields,
            z.object(
                Object.fromEntries(
                    Object.entries(fields).map(([name, field]) => [name, field.schema]),
                ),
            ),
            new Map(),
        ) as TypedObject<TShape, ShapeOutput<TShape>, never>,
};

type FieldsOf<TObject> = TObject extends TypedObject<infer TShape, any, any> ? TShape : never;

/**
 * What a form shows for each error of each of its fields: per field, a function per code that field can
 * report, given the error with the rule's parameters. Fields that report no codes are left out.
 */
export type TypedErrorMessages<TObject, TMessage> = {
    [
        Field in keyof FieldsOf<TObject> as [InferTypedError<FieldsOf<TObject>[Field]>] extends [
            never,
        ]
            ? never
            : Field
    ]: {
        [Code in InferTypedError<FieldsOf<TObject>[Field]>['code']]: (
            error: Extract<InferTypedError<FieldsOf<TObject>[Field]>, { code: Code }>,
        ) => TMessage;
    };
};

/** Shows the error a form library reported for a field with the form's messages for that field. */
export const createErrorRenderer =
    <TObject extends TypedObject<any, any, any>, TMessage>(
        schema: TObject,
        messages: TypedErrorMessages<TObject, TMessage>,
    ) =>
    (field: keyof TypedErrorMessages<TObject, TMessage>, error: ReportedError | undefined) => {
        if (error === undefined) return undefined;

        const typedError: { code: string } = schema.fields[field].readError(error);
        // `readError` gives only the field's own codes, and the messages have a function for each of them.
        const showMessage = (
            messages[field] as Partial<Record<string, (error: { code: string }) => TMessage>>
        )[typedError.code];
        if (showMessage === undefined) {
            throw new Error(
                `The messages of "${String(field)}" miss its code "${typedError.code}".`,
            );
        }

        return showMessage(typedError);
    };
