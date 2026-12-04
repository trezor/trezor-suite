import { type AnyObject, type ObjectSchema, ValidationError } from 'yup';

import { type TradingAmountError, isTradingAmountError } from '@suite-common/trading';

// TEMPORARY(POC): the Yup adapter lives next to the buy form while it has one user. Move it to
// suite/trading/src/utils when sell needs it, and to suite-common/trading/src/validation when
// the validation is synced with native.
export type FormValidation = {
    isValid: boolean;
    errors: Partial<Record<string, TradingAmountError>>;
};

export const FORM_FIELD_ERROR_PARAM = 'fieldError';

const VALID_FORM: FormValidation = { isValid: true, errors: {} };

export const validateFormSchema = <TValues extends AnyObject, TContext>(
    schema: ObjectSchema<TValues, TContext>,
    values: TValues,
    context: TContext,
): FormValidation => {
    try {
        schema.validateSync(values, { context, abortEarly: false });

        return VALID_FORM;
    } catch (error) {
        if (!ValidationError.isError(error)) {
            throw error;
        }

        const errors: FormValidation['errors'] = {};

        error.inner.forEach(({ path, params }) => {
            const fieldError = params?.[FORM_FIELD_ERROR_PARAM];

            if (path && !errors[path] && isTradingAmountError(fieldError)) {
                errors[path] = fieldError;
            }
        });

        return { isValid: false, errors };
    }
};
