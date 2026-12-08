import { String, type TypeError, createType, err, minLength, object, ok } from '@evolu/common';

import { type FieldTypeError } from '@trezor/form-validation';

import { EvoluField } from './EvoluField';
import { createEvoluForm } from './createEvoluForm';

type CodeError = TypeError<'Code'> & {
    readonly reason: 'TooShort' | 'NotDigits';
};

const Code = createType(
    'Code',
    String,
    value =>
        /^\d+$/.test(value) ? ok(value) : err<CodeError>({ type: 'Code', reason: 'NotDigits' }),
    () => 'The code is not valid.',
);

const schema = object({ name: minLength(1)(String), code: Code, note: String });

const exactForm = createEvoluForm(schema, {
    name: { MinLength1: () => 'required' },
    code: { Code: error => error.reason },
    note: {},
});

createEvoluForm(schema, {
    // @ts-expect-error Every error the field can return needs a renderer.
    name: {},
    code: { Code: () => 'invalid' },
    note: {},
});

createEvoluForm(schema, {
    name: { MinLength1: () => 'required' },
    // @ts-expect-error A renderer for an error the field can't return is rejected.
    code: { Code: () => 'invalid', MinLength1: () => 'required' },
    note: {},
});

// @ts-expect-error Every field of the schema needs its renderers.
createEvoluForm(schema, {
    name: { MinLength1: () => 'required' },
    code: { Code: () => 'invalid' },
});

createEvoluForm(schema, {
    name: { MinLength1: () => 'required' },
    code: { Code: () => 'invalid' },
    note: {},
    // @ts-expect-error Renderers for a field the schema lacks are rejected.
    other: {},
});

const CheckFieldTypes = () => {
    const form = exactForm.useForm({
        defaultValues: { name: '', code: '', note: '' },
        onSubmit: ({ value }) => {
            const validatedCode: typeof Code.Output = value.code;
            void validatedCode;

            return { type: 'DeviceCancelled' as const };
        },
    });

    const submitErrorType: 'DeviceCancelled' | undefined = form.submitError?.type;
    void submitErrorType;

    return (
        <>
            <EvoluField form={form} name="code">
                {field => {
                    // Field error is narrowed directly to Code's own Evolu error union.
                    const codeErr: FieldTypeError<typeof Code> | undefined = field.error;
                    const reason: 'TooShort' | 'NotDigits' | undefined = codeErr?.reason;
                    const rendered: 'TooShort' | 'NotDigits' | undefined = field.renderError();

                    // @ts-expect-error Code field cannot produce MinLength1 errors.
                    const wrongErr: FieldTypeError<typeof schema.props.name> | undefined =
                        field.error;

                    void reason;
                    void rendered;
                    void wrongErr;

                    return null;
                }}
            </EvoluField>
            <EvoluField form={form} name="note">
                {field => {
                    // @ts-expect-error A field without renderable errors renders nothing.
                    const noteError: string = field.renderError();
                    void noteError;

                    return null;
                }}
            </EvoluField>
            {/* @ts-expect-error Only the schema's fields are accepted. */}
            <EvoluField form={form} name="other">
                {() => null}
            </EvoluField>
        </>
    );
};

void CheckFieldTypes;
