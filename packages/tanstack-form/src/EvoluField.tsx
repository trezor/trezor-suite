import { type ReactNode } from 'react';

import { Field } from '@tanstack/react-form';

import {
    type FieldRenderedBy,
    type FieldTypeError,
    type FormErrorRenderers,
    type FormSchema,
    type FormSchemaProps,
    getSchemaProps,
    renderFieldTypeError,
} from '@trezor/form-validation';

import { type EvoluForm } from './createEvoluForm';
import { validateWith } from './validateWith';

export type EvoluFieldRenderApi<
    TSchema extends FormSchema,
    TRenderers extends FormErrorRenderers<TSchema>,
    TName extends keyof FormSchemaProps<TSchema> & keyof TRenderers & string,
> = {
    readonly name: TName;
    readonly value: TSchema['Input'][TName];
    readonly onChange: (value: TSchema['Input'][TName]) => void;
    readonly onBlur: () => void;
    readonly error: FieldTypeError<FormSchemaProps<TSchema>[TName]> | undefined;
    readonly errors: readonly FieldTypeError<FormSchemaProps<TSchema>[TName]>[];
    readonly isTouched: boolean;
    readonly isDirty: boolean;
    readonly isBlurred: boolean;
    readonly isValid: boolean;
    readonly isValidating: boolean;
    readonly validate: () => void;
    readonly clearError: () => void;
    readonly renderError: () => FieldRenderedBy<TRenderers[TName]> | undefined;
};

export type EvoluFieldProps<
    TSchema extends FormSchema,
    TRenderers extends FormErrorRenderers<TSchema>,
    TSubmitMeta,
    TSubmitError,
    TName extends keyof FormSchemaProps<TSchema> & keyof TRenderers & string,
> = {
    form: EvoluForm<TSchema, TRenderers, TSubmitMeta, TSubmitError>;
    name: TName;
    children: (field: EvoluFieldRenderApi<TSchema, TRenderers, TName>) => ReactNode;
};

/**
 * Connects a single field of an Evolu-validated TanStack Form. Validates the field with its own
 * Evolu Type so `field.error`, `field.errors`, and `field.renderError()` carry that field's exact
 * error union.
 */
export const EvoluField = <
    TSchema extends FormSchema,
    TRenderers extends FormErrorRenderers<TSchema>,
    TSubmitMeta,
    TSubmitError,
    TName extends keyof FormSchemaProps<TSchema> & keyof TRenderers & string,
>({
    form,
    name,
    children,
}: EvoluFieldProps<TSchema, TRenderers, TSubmitMeta, TSubmitError, TName>) => {
    const schemaProps = getSchemaProps(form.schema);
    const fieldType = schemaProps[name];
    const fieldRenderers = form.renderers[name];

    if (fieldType === undefined) {
        return null;
    }

    return (
        <Field
            form={form.tanstackForm}
            name={name}
            validators={{
                onDynamic: validateWith(fieldType),
            }}
        >
            {field => {
                const errors = field.state.meta.errors as readonly FieldTypeError<
                    FormSchemaProps<TSchema>[TName]
                >[];
                const error = errors[0];

                return children({
                    name,
                    value: field.state.value as TSchema['Input'][TName],
                    onChange: value => field.handleChange(value),
                    onBlur: field.handleBlur,
                    error,
                    errors,
                    isTouched: field.state.meta.isTouched,
                    isDirty: field.state.meta.isDirty,
                    isBlurred: field.state.meta.isBlurred,
                    isValid: field.state.meta.isValid,
                    isValidating: field.state.meta.isValidating,
                    validate: () => {
                        void field.validate('submit');
                    },
                    clearError: () => {
                        field.setMeta(prev => ({
                            ...prev,
                            errorMap: {},
                            errorSourceMap: {},
                        }));
                    },
                    renderError: () => renderFieldTypeError(error, fieldRenderers),
                });
            }}
        </Field>
    );
};
