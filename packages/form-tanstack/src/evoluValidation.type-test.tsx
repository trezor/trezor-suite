import { String, type TypeError, createType, err, minLength, object, ok } from '@evolu/common';
import { useForm } from '@tanstack/react-form';

import {
    type FieldTypeError,
    evoluFormOptions,
    renderFieldTypeError,
    validateFieldType,
} from './evoluValidation';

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

const schema = object({ name: minLength(1)(String), code: Code });

const codeError: FieldTypeError<typeof Code> | undefined = validateFieldType(Code, 'abc');
const renderedReason: 'TooShort' | 'NotDigits' | undefined = renderFieldTypeError(codeError, {
    Code: error => error.reason,
});

// @ts-expect-error Every error the field can return needs a renderer.
renderFieldTypeError(codeError, {});

// @ts-expect-error A renderer for an error the field can't return is rejected.
renderFieldTypeError(codeError, { Code: () => 'invalid', MinLength1: () => 'required' });

// @ts-expect-error A field error cannot be rendered with another field's renderers.
renderFieldTypeError(codeError, { MinLength1: () => 'required' });

const CheckNativeTanStackField = () => {
    const form = useForm({
        defaultValues: { name: '', code: '' },
        ...evoluFormOptions(schema, { mode: 'blur' }),
    });

    return (
        <form.Field name="code">
            {field => {
                // TanStack Form natively narrows the field error from `validateSchema(schema)`.
                const fieldError: FieldTypeError<typeof Code> | undefined =
                    field.state.meta.errors[0];
                const reason: 'TooShort' | 'NotDigits' | undefined = renderFieldTypeError(
                    fieldError,
                    {
                        Code: error => error.reason,
                    },
                );

                // @ts-expect-error Code field cannot produce MinLength1 errors.
                const wrongError: FieldTypeError<typeof schema.props.name> | undefined = fieldError;

                renderFieldTypeError(fieldError, {
                    Code: () => 'invalid',
                    // @ts-expect-error Extra error renderers are rejected on native field errors too.
                    MinLength1: () => 'required',
                });

                void reason;
                void wrongError;

                return null;
            }}
        </form.Field>
    );
};

void renderedReason;
void CheckNativeTanStackField;
