import { type TypeNode } from '@evolu/common';

import { type FieldTypeError, validateFieldType } from '@trezor/form-validation';

type ValidateWithParams = {
    value: unknown;
};

/** Creates a TanStack Form field validator from an Evolu Type, preserving its exact error union. */
export const validateWith =
    <TField extends TypeNode>(fieldType: TField) =>
    ({ value }: ValidateWithParams): FieldTypeError<TField> | undefined =>
        validateFieldType(fieldType, value);
