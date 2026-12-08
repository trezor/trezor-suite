import { type InferErrors, type ObjectError, type TypeError, type TypeNode } from '@evolu/common';

/** Evolu's errors of value shapes the form's own fields always produce correctly, so no form renders them. */
type ShapeError = TypeError<
    'TypeOf' | 'Object' | 'ObjectMissingProperty' | 'ObjectPropertyAccess' | 'ObjectExcessProperty'
>;

export type FormValues = Record<string, unknown>;

type ObjectFormSchema = TypeNode & {
    readonly Input: FormValues;
    readonly Output: FormValues;
    readonly props: Readonly<Record<string, TypeNode>>;
};

type ParentWithObject = {
    readonly parent: ObjectFormSchema | { readonly parent: ObjectFormSchema };
};

type RefinedFormSchema = TypeNode & {
    readonly Input: FormValues;
    readonly Output: FormValues;
    readonly parent: ObjectFormSchema | ParentWithObject;
};

/** An Evolu object schema (or a `createType` refinement wrapping one) describing a form's fields. */
export type FormSchema = ObjectFormSchema | RefinedFormSchema;

/** Extracts the field `props` map from an Evolu object schema or a refinement wrapping one. */
export type FormSchemaProps<TSchema extends FormSchema> = TSchema extends ObjectFormSchema
    ? TSchema['props']
    : TSchema extends { readonly parent: ObjectFormSchema }
      ? TSchema['parent']['props']
      : TSchema extends { readonly parent: { readonly parent: ObjectFormSchema } }
        ? TSchema['parent']['parent']['props']
        : TSchema extends {
                readonly parent: { readonly parent: { readonly parent: ObjectFormSchema } };
            }
          ? TSchema['parent']['parent']['parent']['props']
          : Readonly<Record<string, TypeNode>>;

/** Returns the field `props` map from an Evolu object schema or a refinement wrapping one. */
export const getSchemaProps = <TSchema extends FormSchema>(
    schema: TSchema,
): FormSchemaProps<TSchema> => {
    let current: {
        readonly props?: Readonly<Record<string, TypeNode>>;
        readonly parent?: unknown;
    } = schema;
    while (
        current.props === undefined &&
        typeof current.parent === 'object' &&
        current.parent !== null
    ) {
        current = current.parent;
    }

    return current.props as FormSchemaProps<TSchema>;
};

/** Every error a field's Type can return and the form has to show. */
export type FieldTypeError<TField extends TypeNode> = Exclude<InferErrors<TField>, ShapeError>;

/** Maps every error in an Evolu error union to its rendered output (text, component, etc.). */
export type ErrorRenderers<TError extends TypeError, TRendered = unknown> = {
    readonly [Type in TError['type']]: (error: Extract<TError, TypeError<Type>>) => TRendered;
};

/** Rejects renderers for error types outside the given Evolu error union. */
export type ExactErrorRenderers<TRenderers, TError extends TypeError> = {
    readonly [Type in keyof TRenderers]: Type extends TError['type'] ? TRenderers[Type] : never;
};

/** How each error of one field is shown: a text, a component, or anything else the platform needs. */
export type FieldErrorRenderers<TField extends TypeNode, TRendered = unknown> = ErrorRenderers<
    FieldTypeError<TField>,
    TRendered
>;

/** Rejects renderers for errors a field can't return. */
export type ExactFieldErrorRenderers<TRenderers, TField extends TypeNode> = ExactErrorRenderers<
    TRenderers,
    FieldTypeError<TField>
>;

/** The error renderers of every field of a form schema. */
export type FormErrorRenderers<TSchema extends FormSchema, TRendered = unknown> = {
    readonly [Name in keyof FormSchemaProps<TSchema>]: FieldErrorRenderers<
        FormSchemaProps<TSchema>[Name],
        TRendered
    >;
};

/** Rejects renderers for fields the schema lacks and for errors a field can't return. */
export type ExactFormErrorRenderers<TRenderers, TSchema extends FormSchema> = {
    readonly [Name in keyof TRenderers]: Name extends keyof FormSchemaProps<TSchema>
        ? ExactFieldErrorRenderers<TRenderers[Name], FormSchemaProps<TSchema>[Name]>
        : never;
};

export type FieldRenderedBy<TFieldRenderers> = {
    [Type in keyof TFieldRenderers]: TFieldRenderers[Type] extends (
        ...args: never[]
    ) => infer TRendered
        ? TRendered
        : never;
}[keyof TFieldRenderers];

/** Extracts per-property errors from an Evolu `ObjectError`, or `null` when the error belongs to the whole object. */
export const getPropertyErrors = (error: TypeError) => {
    const { reason } = error as ObjectError;

    return error.type === 'Object' && typeof reason === 'object' && reason.kind === 'Properties'
        ? (reason.errors as Readonly<Record<string, TypeError | undefined>>)
        : null;
};

/** Validates a single field value against its Evolu Type and returns its typed error, or `undefined` when valid. */
export const validateFieldType = <TField extends TypeNode>(
    fieldType: TField,
    value: unknown,
): FieldTypeError<TField> | undefined => {
    const result = fieldType.fromUnknown(value);

    return result.ok ? undefined : (result.error as FieldTypeError<TField>);
};

/** Renders a typed Evolu field error with its matching renderer map. */
export const renderFieldTypeError = <
    TError extends TypeError,
    TRenderers extends ErrorRenderers<TError>,
>(
    error: TError | undefined,
    renderers: TRenderers,
): FieldRenderedBy<TRenderers> | undefined => {
    if (error === undefined) return undefined;

    const fieldRenderers = renderers as unknown as Readonly<
        Record<string, ((typeError: TError) => FieldRenderedBy<TRenderers>) | undefined>
    >;

    return fieldRenderers[error.type]?.(error);
};
