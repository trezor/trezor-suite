import { type InferErrors, type TypeError, type TypeNode } from '@evolu/common';
import { type AnyFieldApi, type AnyFormApi, revalidateLogic } from '@tanstack/react-form';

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

export type FieldRenderedBy<TFieldRenderers> = {
    [Type in keyof TFieldRenderers]: TFieldRenderers[Type] extends (
        ...args: never[]
    ) => infer TRendered
        ? TRendered
        : never;
}[keyof TFieldRenderers];

export type SchemaFieldErrors<TSchema extends FormSchema> = {
    readonly [Name in keyof FormSchemaProps<TSchema>]?: FieldTypeError<
        FormSchemaProps<TSchema>[Name]
    >;
};

export type SchemaValidationResult<TSchema extends FormSchema> = {
    readonly form?: TypeError;
    readonly fields: SchemaFieldErrors<TSchema>;
};

type ValidateSchemaParams<TSchema extends FormSchema> = {
    value: TSchema['Input'];
    formApi: AnyFormApi;
};

const getSchemaProps = (schema: FormSchema): Readonly<Record<string, TypeNode>> => {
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

    return current.props ?? {};
};

/** Validates a single field value against its Evolu Type and returns its typed error, or `undefined` when valid. */
export const validateFieldType = <TField extends TypeNode>(
    fieldType: TField,
    value: unknown,
): FieldTypeError<TField> | undefined => {
    const result = fieldType.fromUnknown(value);

    return result.ok ? undefined : (result.error as FieldTypeError<TField>);
};

/**
 * Creates a TanStack Form validator from an Evolu object schema.
 *
 * Returns per-field Evolu errors keyed by field name so TanStack Form natively narrows
 * `field.state.meta.errors[0]` to each field's own `FieldTypeError` union. Before the first submit,
 * untouched default fields are skipped so blurring one field does not report errors on others.
 */
export const validateSchema = <TSchema extends FormSchema>(schema: TSchema) => {
    const props = getSchemaProps(schema);

    return ({
        value,
        formApi,
    }: ValidateSchemaParams<TSchema>): SchemaValidationResult<TSchema> | undefined => {
        const isSubmittingOrSubmitted = formApi.state.submissionAttempts > 0;
        const fields: Record<string, TypeError | undefined> = {};
        let hasFieldError = false;

        for (const [name, fieldType] of Object.entries(props)) {
            const meta = formApi.getFieldMeta(name);
            // Before the first submit, skip untouched fields still at their default value so
            // blurring one field does not report errors on fields the user hasn't visited yet.
            if (!isSubmittingOrSubmitted && !meta?.isBlurred && (meta?.isDefaultValue ?? true)) {
                continue;
            }

            const error = validateFieldType(fieldType, value[name]);
            if (error !== undefined) {
                fields[name] = error;
                hasFieldError = true;
            }
        }

        if (hasFieldError) {
            return { fields: fields as SchemaFieldErrors<TSchema> };
        }

        if (isSubmittingOrSubmitted) {
            // Check whole-object refinements (e.g. `createType(..., object(...))`) once all
            // individual fields pass.
            const result = schema.fromUnknown(value, { errors: 'all' });
            if (!result.ok) {
                return { form: result.error, fields: {} };
            }
        }

        return undefined;
    };
};

/** Renders a typed Evolu field error with its matching exact renderer map. */
export const renderFieldTypeError = <
    TError extends TypeError,
    TRenderers extends ErrorRenderers<TError>,
>(
    error: TError | undefined,
    renderers: TRenderers & ExactErrorRenderers<TRenderers, TError>,
): FieldRenderedBy<TRenderers> | undefined => {
    if (error === undefined) return undefined;

    const fieldRenderers = renderers as unknown as Readonly<
        Record<string, ((typeError: TError) => FieldRenderedBy<TRenderers>) | undefined>
    >;

    return fieldRenderers[error.type]?.(error);
};

/** Clears all validation errors on a TanStack Form field. */
export const clearFieldError = (field: Pick<AnyFieldApi, 'setMeta'>) => {
    field.setMeta(prev => ({
        ...prev,
        errorMap: {},
        errorSourceMap: {},
    }));
};

/** Declares a typed optional submit-meta slot without an `as` cast. */
export const submitMeta = <TSubmitMeta>(): TSubmitMeta | undefined => undefined;

export type EvoluFormMode = 'blur' | 'change' | 'submit';

export type EvoluFormOptionsConfig = {
    mode?: EvoluFormMode;
    reValidateMode?: EvoluFormMode;
};

type OnSubmitInvalidParams = {
    formApi: AnyFormApi;
};

/**
 * Returns the TanStack Form options that wire an Evolu schema into native `useForm(...)` while
 * keeping per-field error narrowing on `<form.Field>` and reporting all invalid fields on submit
 * even after an earlier blur failure.
 */
export const evoluFormOptions = <TSchema extends FormSchema>(
    schema: TSchema,
    { mode = 'submit', reValidateMode = 'change' }: EvoluFormOptionsConfig = {},
) => ({
    canSubmitWhenInvalid: true as const,
    validationLogic: revalidateLogic({ mode, modeAfterSubmission: reValidateMode }),
    validators: {
        onDynamic: validateSchema(schema),
    },
    onSubmitInvalid: ({ formApi }: OnSubmitInvalidParams) => {
        // When an earlier blur already made a field invalid, TanStack stops after
        // `validateAllFields` before running form-level `validate('submit')`, so trigger it here
        // to surface errors on every remaining invalid field.
        void formApi.validate('submit');
    },
});
