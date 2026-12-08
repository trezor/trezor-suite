import { String, minLength, object } from '@evolu/common';

import { getPropertyErrors, renderFieldTypeError, validateFieldType } from './formValidation';

const requiredString = minLength(1)(String);
const fieldSchema = object({ name: requiredString, code: requiredString });

describe('formValidation', () => {
    it('validates a single field and renders its typed error', () => {
        const error = validateFieldType(requiredString, '');

        expect(error?.type).toBe('MinLength1');
        expect(renderFieldTypeError(error, { MinLength1: () => 'required' })).toBe('required');
    });

    it('returns undefined for a valid field value', () => {
        const error = validateFieldType(requiredString, 'Ada');

        expect(error).toBeUndefined();
        expect(renderFieldTypeError(error, { MinLength1: () => 'required' })).toBeUndefined();
    });

    it('extracts per-property errors from an Evolu object failure', () => {
        const result = fieldSchema.fromUnknown({ name: '', code: '' }, { errors: 'all' });

        expect(result.ok).toBe(false);
        if (!result.ok) {
            const propertyErrors = getPropertyErrors(result.error);

            expect(propertyErrors?.name?.type).toBe('MinLength1');
            expect(propertyErrors?.code?.type).toBe('MinLength1');
        }
    });

    it('returns null when the failure belongs to the whole object rather than its properties', () => {
        const result = fieldSchema.fromUnknown(null, { errors: 'all' });

        expect(result.ok).toBe(false);
        if (!result.ok) {
            expect(getPropertyErrors(result.error)).toBeNull();
        }
    });
});
