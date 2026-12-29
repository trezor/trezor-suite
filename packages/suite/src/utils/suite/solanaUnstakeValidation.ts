import { type TranslationFunction } from '@suite/intl';
import { getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { getSolanaUnstakeAmountBounds } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { fromBaseCurrencyToCryptoUnit, toFiatCurrency } from '@suite-common/wallet-utils';
import { BigNumber } from '@trezor/utils';

interface ValidateSolanaUnstakeAmountOptions {
    account: Account;
}

export const validateSolanaUnstakeAmount =
    (translationString: TranslationFunction, { account }: ValidateSolanaUnstakeAmountOptions) =>
    (value?: string) => {
        if (!value) return;

        const bounds = getSolanaUnstakeAmountBounds(account, value);
        if (!bounds) return;

        const displaySymbol = getNetworkDisplaySymbol(account.symbol);

        // the fiat approximations are only rendered in the rich <Translation> banner
        return bounds.closestLower
            ? translationString('TR_EARN_STAKING_SOL_INVALID_UNSTAKE_AMOUNT', {
                  lower: bounds.closestLower,
                  higher: bounds.closestHigher,
                  displaySymbol,
                  lowerFiat: '',
                  higherFiat: '',
              })
            : translationString('TR_EARN_STAKING_SOL_INVALID_UNSTAKE_AMOUNT_HIGHER_ONLY', {
                  higher: bounds.closestHigher,
                  displaySymbol,
                  higherFiat: '',
              });
    };

interface ValidateSolanaUnstakeFiatAmountOptions {
    account: Account;
    decimals: number;
    rate?: number;
}

export const validateSolanaUnstakeFiatAmount =
    (
        translationString: TranslationFunction,
        { account, decimals, rate }: ValidateSolanaUnstakeFiatAmountOptions,
    ) =>
    (value?: string, formValues?: { outputs?: { amount?: string }[] }) => {
        if (!value) return;

        const cryptoAmount = fromBaseCurrencyToCryptoUnit({ fiatAmount: value, rate })?.toFixed(
            decimals,
        );
        if (!cryptoAmount) return;

        const outputAmount = formValues?.outputs?.[0]?.amount;
        const isFiatOfOutputAmount =
            !!outputAmount &&
            toFiatCurrency({ amount: outputAmount, rate })?.toFixed(2, BigNumber.ROUND_FLOOR) ===
                value;

        return validateSolanaUnstakeAmount(translationString, { account })(
            isFiatOfOutputAmount ? outputAmount : cryptoAmount,
        );
    };
