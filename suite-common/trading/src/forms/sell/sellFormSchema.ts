import * as yup from 'yup';

import { type Account } from '@suite-common/wallet-types';

import { type TradingAmountLimitProps } from '../../types';
import { cryptoInputToUnits } from '../../utils/cryptoInputUtils';
import {
    validateTradingAmountBalance,
    validateTradingAmountDecimals,
    validateTradingAmountIsInteger,
    validateTradingAmountIsPositive,
    validateTradingAmountNetworkReserve,
    validateTradingCryptoAmountLimits,
    validateTradingFiatAmountLimits,
} from '../../validation/tradingAmountValidation';
import {
    type TradingAmountBlock,
    toTradingAmountYupTest,
} from '../../validation/validateFormSchema';

export type SellFormValidationValues = {
    amount: string;
};

export type SellFormValidationContext = {
    amountInCrypto: boolean;
    amountLimits: TradingAmountLimitProps | undefined;
    fiatDecimals: number;
    cryptoDecimals: number;
    isAmountInSats: boolean;
    account: Account | undefined;
    contractAddress: string | undefined;
    isNetworkReserveEnabled: boolean;
};

type AmountBlock = TradingAmountBlock<SellFormValidationContext>;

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
    (amount, { account, contractAddress, isAmountInSats }) =>
        validateTradingAmountBalance(amount, { account, contractAddress, isAmountInSats }),
    (
        amount,
        { account, contractAddress, isNetworkReserveEnabled, cryptoDecimals, isAmountInSats },
    ) =>
        validateTradingAmountNetworkReserve(
            cryptoInputToUnits({ value: amount, isAmountInSats, decimals: cryptoDecimals }),
            { account, contractAddress, isNetworkReserveEnabled },
        ),
    (amount, { amountLimits, cryptoDecimals, isAmountInSats }) =>
        validateTradingCryptoAmountLimits(
            cryptoInputToUnits({ value: amount, isAmountInSats, decimals: cryptoDecimals }),
            { amountLimits, decimals: cryptoDecimals },
        ),
];

export const sellFormSchema: yup.ObjectSchema<SellFormValidationValues, SellFormValidationContext> =
    yup.object({
        amount: yup
            .string<string, SellFormValidationContext>()
            .defined()
            .test(
                'amount',
                toTradingAmountYupTest<SellFormValidationContext>(context =>
                    context.amountInCrypto ? cryptoAmountBlocks : fiatAmountBlocks,
                ),
            ),
    });
