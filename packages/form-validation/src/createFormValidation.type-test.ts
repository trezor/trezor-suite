import { String, type TypeError, createType, err, minLength, object, ok } from '@evolu/common';

import { createFormValidation } from './createFormValidation';

interface CodeError extends TypeError<'Code'> {
    readonly reason: 'TooShort' | 'NotDigits';
}

const Code = createType(
    'Code',
    String,
    value =>
        /^\d+$/.test(value) ? ok(value) : err<CodeError>({ type: 'Code', reason: 'NotDigits' }),
    () => 'The code is not valid.',
);

const schema = object({ name: minLength(1)(String), code: Code, note: String });

const exact = createFormValidation(schema, {
    name: { MinLength1: () => 'required' },
    code: { Code: (error: CodeError) => error.reason },
    note: {},
});

createFormValidation(schema, {
    // @ts-expect-error Every error the field can return needs a renderer.
    name: {},
    code: { Code: () => 'invalid' },
    note: {},
});

createFormValidation(schema, {
    name: { MinLength1: () => 'required' },
    // @ts-expect-error A renderer for an error the field can't return is rejected.
    code: { Code: () => 'invalid', MinLength1: () => 'required' },
    note: {},
});

// @ts-expect-error Every field of the schema needs its renderers.
createFormValidation(schema, {
    name: { MinLength1: () => 'required' },
    code: { Code: () => 'invalid' },
});

createFormValidation(schema, {
    name: { MinLength1: () => 'required' },
    code: { Code: () => 'invalid' },
    note: {},
    // @ts-expect-error Renderers for a field the schema lacks are rejected.
    other: {},
});

const nameError: string | undefined = exact.renderError('name', undefined);

// @ts-expect-error A field without renderable errors renders nothing.
const noteError: string = exact.renderError('note', undefined);

// @ts-expect-error Only the schema's fields can be rendered.
exact.renderError('other', undefined);

void nameError;
void noteError;
