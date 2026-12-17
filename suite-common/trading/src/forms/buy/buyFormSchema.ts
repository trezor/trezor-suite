import * as yup from 'yup';

import { type TradingAmountLimitProps } from '../../types';
import { cryptoInputToUnits } from '../../utils/cryptoInputUtils';
import {
    type TradingAmountError,
    validateTradingAmountDecimals,
    validateTradingAmountIsInteger,
    validateTradingAmountIsPositive,
    validateTradingCryptoAmountLimits,
    validateTradingFiatAmountLimits,
} from '../../validation/tradingAmountValidation';
import { FORM_FIELD_ERROR_PARAM } from '../../validation/validateFormSchema';

export type BuyFormValidationValues = {
    amount: string;
};

export type BuyFormValidationContext = {
    amountInCrypto: boolean;
    amountLimits: TradingAmountLimitProps | undefined;
    fiatDecimals: number;
    cryptoDecimals: number;
    isAmountInSats: boolean;
};

type AmountBlock = (
    amount: string,
    context: BuyFormValidationContext,
) => TradingAmountError | undefined;

const fiatAmountBlocks: AmountBlock[] = [
    validateTradingAmountIsPositive,
    (amount, { fiatDecimals }) => validateTradingAmountDecimals(amount, { decimals: fiatDecimals }),
    (amount, { amountLimits }) => validateTradingFiatAmountLimits(amount, { amountLimits }),
];

const cryptoAmountBlocks: AmountBlock[] = [
    validateTradingAmountIsPositive,
    (amount, { cryptoDecimals, isAmountInSats }) =>
        isAmountInSats
            ? validateTradingAmountIsInteger(amount)
            : validateTradingAmountDecimals(amount, { decimals: cryptoDecimals }),
    (amount, { amountLimits, cryptoDecimals, isAmountInSats }) =>
        validateTradingCryptoAmountLimits(
            cryptoInputToUnits({ value: amount, isAmountInSats, decimals: cryptoDecimals }),
            { amountLimits, decimals: cryptoDecimals },
        ),
];

// TODO: the block-to-Yup-test wiring is written inline. Replace it with a shared
// adapter (e.g. `toTradingYupTest(block)`) when validateFormSchema moves to a shared place.
export const buyFormSchema: yup.ObjectSchema<BuyFormValidationValues, BuyFormValidationContext> =
    yup.object({
        amount: yup
            .string<string, BuyFormValidationContext>()
            .defined()
            .test('amount', (amount, testContext) => {
                const { context } = testContext.options;

                if (!context) {
                    return true;
                }

                const blocks = context.amountInCrypto ? cryptoAmountBlocks : fiatAmountBlocks;
                const error = blocks.map(block => block(amount, context)).find(Boolean);

                return error
                    ? testContext.createError({
                          type: error.type,
                          params: { [FORM_FIELD_ERROR_PARAM]: error },
                      })
                    : true;
            }),
    });
