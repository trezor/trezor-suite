import { useState } from 'react';

import {
    type AnyFormApi,
    type ValidationLogicFn,
    revalidateLogic,
    useStore,
    useForm as useTanStackForm,
} from '@tanstack/react-form';

import {
    type ExactFormErrorRenderers,
    type FormErrorRenderers,
    type FormSchema,
} from '@trezor/form-validation';

export type EvoluFormMode = 'blur' | 'change' | 'submit';

type FormSubmitEvent = {
    preventDefault: () => void;
};

type SubmitOutcome<TSubmitError> =
    | { readonly status: 'idle' }
    | { readonly status: 'succeeded' }
    | { readonly status: 'failed'; readonly error: TSubmitError };

export type EvoluFormSubmitContext<TSchema extends FormSchema, TSubmitMeta> = {
    value: TSchema['Output'];
    meta: TSubmitMeta;
    setFieldValue: <TName extends keyof TSchema['Input'] & string>(
        name: TName,
        value: TSchema['Input'][TName],
    ) => void;
};

export type UseEvoluFormOptions<
    TSchema extends FormSchema,
    TSubmitMeta = undefined,
    TSubmitResult = void,
> = {
    defaultValues: TSchema['Input'];
    mode?: EvoluFormMode;
    reValidateMode?: EvoluFormMode;
    clearSubmitErrorOnChange?: boolean;
    onSubmitMeta?: TSubmitMeta;
    onSubmit: (
        context: EvoluFormSubmitContext<TSchema, TSubmitMeta>,
    ) => TSubmitResult | Promise<TSubmitResult>;
};

export type EvoluFormHandleSubmit<TSubmitMeta> = [undefined] extends [TSubmitMeta]
    ? (meta?: TSubmitMeta) => Promise<void>
    : (meta: TSubmitMeta) => Promise<void>;

export type EvoluForm<
    TSchema extends FormSchema,
    TRenderers extends FormErrorRenderers<TSchema>,
    TSubmitMeta = undefined,
    TSubmitError = never,
> = {
    readonly schema: TSchema;
    readonly renderers: TRenderers;
    readonly tanstackForm: AnyFormApi;
    readonly store: AnyFormApi['store'];
    readonly isSubmitting: boolean;
    readonly isSubmitted: boolean;
    readonly isSubmitSuccessful: boolean;
    readonly submitError: TSubmitError | undefined;
    readonly setFieldValue: <TName extends keyof TSchema['Input'] & string>(
        name: TName,
        value: TSchema['Input'][TName],
    ) => void;
    readonly handleSubmit: EvoluFormHandleSubmit<TSubmitMeta>;
    readonly handleFormSubmit: (event: FormSubmitEvent) => void;
    readonly reset: () => void;
};

/** Declares a typed optional submit-meta slot without an `as` cast. */
export const submitMeta = <TSubmitMeta>(): TSubmitMeta | undefined => undefined;

const createValidationLogic = (
    mode: EvoluFormMode,
    reValidateMode: EvoluFormMode,
): ValidationLogicFn =>
    revalidateLogic({
        mode,
        modeAfterSubmission: reValidateMode,
    });

/**
 * Binds an Evolu object schema and its exhaustive per-field error renderers to TanStack Form.
 * Mounted fields validate with their own Evolu Type so errors keep each field's exact type, while
 * submit parses the whole schema and hands branded `schema.Output` values to `onSubmit`.
 */
export const createEvoluForm = <
    TSchema extends FormSchema,
    TRenderers extends FormErrorRenderers<TSchema>,
>(
    schema: TSchema,
    renderers: TRenderers & ExactFormErrorRenderers<TRenderers, TSchema>,
) => {
    const useForm = <TSubmitMeta = undefined, TSubmitResult = void>({
        defaultValues,
        mode = 'submit',
        reValidateMode = 'change',
        clearSubmitErrorOnChange = true,
        onSubmitMeta,
        onSubmit,
    }: UseEvoluFormOptions<TSchema, TSubmitMeta, TSubmitResult>): EvoluForm<
        TSchema,
        TRenderers,
        TSubmitMeta,
        Exclude<Awaited<TSubmitResult>, void | undefined>
    > => {
        type TSubmitError = Exclude<Awaited<TSubmitResult>, void | undefined>;

        const [submitOutcome, setSubmitOutcome] = useState<SubmitOutcome<TSubmitError>>({
            status: 'idle',
        });

        const tanstackForm = useTanStackForm({
            defaultValues,
            // Always allow submit clicks to run validation across all fields even if one field
            // already failed on blur.
            canSubmitWhenInvalid: true,
            validationLogic: createValidationLogic(mode, reValidateMode),
            onSubmitMeta: onSubmitMeta as TSubmitMeta,
            validators: {
                // Guards whole-object refinements and any schema properties without a mounted field.
                onSubmit: ({ value }) => {
                    const result = schema.fromUnknown(value, { errors: 'all' });

                    return result.ok ? undefined : result.error;
                },
            },
            listeners: {
                onChange: () => {
                    if (clearSubmitErrorOnChange) {
                        setSubmitOutcome(prev =>
                            prev.status === 'failed' ? { status: 'idle' } : prev,
                        );
                    }
                },
            },
            onSubmit: async ({ value, meta, formApi }) => {
                const result = schema.fromUnknown(value, { errors: 'all' });

                if (!result.ok) {
                    return;
                }

                setSubmitOutcome({ status: 'idle' });

                const setFieldValue = <TName extends keyof TSchema['Input'] & string>(
                    name: TName,
                    fieldValue: TSchema['Input'][TName],
                ) => {
                    formApi.setFieldValue(name, fieldValue as never);
                };

                const submitResult = await onSubmit({
                    value: result.value as TSchema['Output'],
                    meta,
                    setFieldValue,
                });

                if (submitResult !== undefined) {
                    setSubmitOutcome({
                        status: 'failed',
                        error: submitResult as TSubmitError,
                    });

                    return;
                }

                setSubmitOutcome({ status: 'succeeded' });
            },
        });

        const isSubmitting = useStore(tanstackForm.store, state => state.isSubmitting);
        const isSubmitted = useStore(tanstackForm.store, state => state.submissionAttempts > 0);

        const setFieldValue = <TName extends keyof TSchema['Input'] & string>(
            name: TName,
            fieldValue: TSchema['Input'][TName],
        ) => {
            tanstackForm.setFieldValue(name, fieldValue as never);
        };

        const handleSubmit = (async (meta?: TSubmitMeta) => {
            await tanstackForm.handleSubmit(meta as TSubmitMeta);
        }) as EvoluFormHandleSubmit<TSubmitMeta>;

        const handleFormSubmit = (event: FormSubmitEvent) => {
            event.preventDefault();
            void tanstackForm.handleSubmit();
        };

        const reset = () => {
            tanstackForm.reset();
            setSubmitOutcome({ status: 'idle' });
        };

        return {
            schema,
            renderers,
            tanstackForm,
            store: tanstackForm.store,
            isSubmitting,
            isSubmitted,
            isSubmitSuccessful: submitOutcome.status === 'succeeded',
            submitError: submitOutcome.status === 'failed' ? submitOutcome.error : undefined,
            setFieldValue,
            handleSubmit,
            handleFormSubmit,
            reset,
        };
    };

    return { schema, renderers, useForm };
};
