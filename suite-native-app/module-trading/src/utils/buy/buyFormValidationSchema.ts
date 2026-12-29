import { yup } from '@suite-native/forms';

import {
    createCryptoLimitTest,
    fiatAmountInputValidationSchema,
} from '../general/validationSchemes';

export const CRYPTO_MAX_FORM_TYPE = 'crypto-max';
export const CRYPTO_MIN_FORM_TYPE = 'crypto-min';

export const buyFormValidationSchema = yup.object({
    cryptoValue: yup
        .number()
        // This (untranslated) error will be hopefully never displayed to user,
        // but let's keep it here just to be safe
        .typeError('Invalid number')
        .min(0, 'Invalid value')
        .test(CRYPTO_MIN_FORM_TYPE, createCryptoLimitTest('min', 'currency'))
        .test(CRYPTO_MAX_FORM_TYPE, createCryptoLimitTest('max', 'currency')),
    fiatValue: fiatAmountInputValidationSchema,
});
