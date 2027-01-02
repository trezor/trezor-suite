import * as yup from 'yup';

import { type TradingAmountLimitProps } from '../../types';
import { cryptoInputToUnits } from '../../utils/cryptoInputUtils';
import {
    validateTradingAmountDecimals,
    validateTradingAmountIsInteger,
    validateTradingAmountIsPositive,
    validateTradingCryptoAmountLimits,
    validateTradingFiatAmountLimits,
} from '../../validation/tradingAmountValidation';
import {
    type TradingAmountBlock,
    toTradingAmountYupTest,
} from '../../validation/validateFormSchema';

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

type AmountBlock = TradingAmountBlock<BuyFormValidationContext>;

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

export const buyFormSchema: yup.ObjectSchema<BuyFormValidationValues, BuyFormValidationContext> =
    yup.object({
        amount: yup
            .string<string, BuyFormValidationContext>()
            .defined()
            .test(
                'amount',
                toTradingAmountYupTest<BuyFormValidationContext>(context =>
                    context.amountInCrypto ? cryptoAmountBlocks : fiatAmountBlocks,
                ),
            ),
    });
