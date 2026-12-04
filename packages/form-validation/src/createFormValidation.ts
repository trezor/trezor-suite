import {
    type FieldErrors,
    type FieldValues,
    type Resolver,
    type FieldError as RhfFieldError,
} from 'react-hook-form';

import { type InferErrors, type ObjectError, type TypeError, type TypeNode } from '@evolu/common';

/** Evolu's errors of value shapes the form's own fields always produce correctly, so no form renders them. */
type ShapeError = TypeError<
    'TypeOf' | 'Object' | 'ObjectMissingProperty' | 'ObjectPropertyAccess' | 'ObjectExcessProperty'
>;

type FormSchema = TypeNode & {
    readonly Input: FieldValues;
    readonly Output: FieldValues;
    readonly props: Readonly<Record<string, TypeNode>>;
};

/** Every error a field's Type can return and the form has to show. */
export type FieldTypeError<TField extends TypeNode> = Exclude<InferErrors<TField>, ShapeError>;

/** How each error of one field is shown: a text, a component, or anything else the platform needs. */
export type FieldErrorRenderers<TField extends TypeNode, TRendered = unknown> = {
    readonly [Type in FieldTypeError<TField>['type']]: (
        error: Extract<FieldTypeError<TField>, TypeError<Type>>,
    ) => TRendered;
};

/** The error renderers of every field of a form schema. */
export type FormErrorRenderers<TSchema extends FormSchema, TRendered = unknown> = {
    readonly [Name in keyof TSchema['props']]: FieldErrorRenderers<
        TSchema['props'][Name],
        TRendered
    >;
};

/** Rejects renderers for fields the schema lacks and for errors a field can't return. */
type ExactFormErrorRenderers<TRenderers, TSchema extends FormSchema> = {
    readonly [Name in keyof TRenderers]: Name extends keyof TSchema['props']
        ? {
              readonly [Type in keyof TRenderers[Name]]: Type extends FieldTypeError<
                  TSchema['props'][Name]
              >['type']
                  ? TRenderers[Name][Type]
                  : never;
          }
        : never;
};

type FieldRenderedBy<TFieldRenderers> = {
    [Type in keyof TFieldRenderers]: TFieldRenderers[Type] extends (
        ...args: never[]
    ) => infer TRendered
        ? TRendered
        : never;
}[keyof TFieldRenderers];

type TypedFieldError = RhfFieldError & { readonly typeError: TypeError };

const getPropertyErrors = (error: TypeError) => {
    const { reason } = error as ObjectError;

    return error.type === 'Object' && typeof reason === 'object' && reason.kind === 'Properties'
        ? (reason.errors as Readonly<Record<string, TypeError | undefined>>)
        : null;
};

/**
 * Validates a form with an Evolu object schema and keeps each field's Evolu error as it is, so the
 * form shows it with the renderer its field maps to the error.
 */
export const createFormValidation = <
    TSchema extends FormSchema,
    TRenderers extends FormErrorRenderers<TSchema>,
>(
    schema: TSchema,
    renderers: TRenderers & ExactFormErrorRenderers<TRenderers, TSchema>,
) => {
    const resolver: Resolver<TSchema['Input'], unknown, TSchema['Output']> = values => {
        const result = schema.fromUnknown(values, { errors: 'all' });

        if (result.ok) return { values: result.value as TSchema['Output'], errors: {} };

        const propertyErrors = getPropertyErrors(result.error);
        // An error of the whole form still has to keep it from submitting.
        if (propertyErrors === null) {
            return {
                values: {},
                errors: { root: { type: result.error.type } } as FieldErrors<TSchema['Input']>,
            };
        }

        const errors: FieldErrors = {};
        for (const [name, typeError] of Object.entries(propertyErrors)) {
            if (typeError !== undefined) {
                errors[name] = { type: typeError.type, typeError } satisfies TypedFieldError;
            }
        }

        return { values: {}, errors: errors as FieldErrors<TSchema['Input']> };
    };

    /** Renders the error of the named field with that field's renderers. */
    const renderError = <TName extends keyof TSchema['props'] & keyof TRenderers>(
        name: TName,
        fieldError: RhfFieldError | undefined,
    ): FieldRenderedBy<TRenderers[TName]> | undefined => {
        if (fieldError === undefined || !('typeError' in fieldError)) return undefined;
        // The resolver stores each field's own Evolu error under the field's name.
        const { typeError } = fieldError as RhfFieldError & {
            readonly typeError: FieldTypeError<TSchema['props'][TName]>;
        };
        const fieldRenderers = renderers[name] as Readonly<
            Record<
                string,
                ((error: typeof typeError) => FieldRenderedBy<TRenderers[TName]>) | undefined
            >
        >;

        return fieldRenderers[typeError.type]?.(typeError);
    };

    return { resolver, renderError };
};
