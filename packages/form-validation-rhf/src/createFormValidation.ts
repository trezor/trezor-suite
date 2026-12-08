import { type FieldErrors, type Resolver, type FieldError as RhfFieldError } from 'react-hook-form';

import { type TypeError } from '@evolu/common';

import {
    type ExactFormErrorRenderers,
    type FieldRenderedBy,
    type FieldTypeError,
    type FormErrorRenderers,
    type FormSchema,
    type FormSchemaProps,
    getPropertyErrors,
    renderFieldTypeError,
} from '@trezor/form-validation';

type TypedFieldError = RhfFieldError & { readonly typeError: TypeError };

/**
 * Validates a react-hook-form with an Evolu object schema and keeps each field's Evolu error as it
 * is, so the form shows it with the renderer its field maps to the error.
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
    const renderError = <TName extends keyof FormSchemaProps<TSchema> & keyof TRenderers>(
        name: TName,
        fieldError: RhfFieldError | undefined,
    ): FieldRenderedBy<TRenderers[TName]> | undefined => {
        if (fieldError === undefined || !('typeError' in fieldError)) return undefined;
        // The resolver stores each field's own Evolu error under the field's name.
        const { typeError } = fieldError as RhfFieldError & {
            readonly typeError: FieldTypeError<FormSchemaProps<TSchema>[TName]>;
        };

        const fieldRenderers: TRenderers[TName] = renderers[name];

        return renderFieldTypeError(typeError, fieldRenderers);
    };

    return { resolver, renderError };
};
