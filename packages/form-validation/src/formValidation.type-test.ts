import { String, type TypeError, createType, err, minLength, ok } from '@evolu/common';

import { type FieldTypeError, renderFieldTypeError, validateFieldType } from './formValidation';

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

const Name = minLength(1)(String);

const codeError: FieldTypeError<typeof Code> | undefined = validateFieldType(Code, 'abc');
const renderedReason: 'TooShort' | 'NotDigits' | undefined = renderFieldTypeError(codeError, {
    Code: error => error.reason,
});

const nameError = validateFieldType(Name, '');
const renderedName: string | undefined = renderFieldTypeError(nameError, {
    MinLength1: () => 'required',
});

// @ts-expect-error A field error cannot be rendered with another field's renderers.
renderFieldTypeError(codeError, { MinLength1: () => 'required' });

// @ts-expect-error Every error the field can return needs a renderer.
renderFieldTypeError(nameError, {});

void renderedReason;
void renderedName;
