import { getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { isDecimalsValid } from '@suite-common/wallet-utils';
import { yup } from '@suite-native/forms';
import { type Translate } from '@suite-native/intl';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

export type EarnFormContext = {
    symbol?: NetworkSymbol;
    availableBalance?: string;
    minAmount?: string;
    maxAmount?: string;
    maxStakeAmount?: string;
    decimals?: number;
    translate: Translate;
    formatCryptoAmount?: (amount: string) => string;
};

export const earnFormValidationSchema = yup.object({
    amount: yup
        .string()
        .required('Amount is required.')
        .matches(/^\d*\.?\d+$/, 'Invalid decimal value.')
        .test('min-amount', 'Amount is below minimum.', function (value) {
            const {
                symbol,
                minAmount,
                translate,
                formatCryptoAmount = (amount: string) => amount,
            } = this.options.context as EarnFormContext;

            if (!value || !symbol || minAmount === undefined) return true;

            if (new BigNumber(value).lt(minAmount)) {
                return this.createError({
                    message: translate('earn.stakingFormScreen.validation.amountBelowMinimum', {
                        amount: formatCryptoAmount(minAmount),
                        symbol: getNetworkDisplaySymbol(symbol),
                    }),
                });
            }

            return true;
        })
        .test('max-amount', 'Amount exceeds maximum.', function (value) {
            const {
                maxStakeAmount,
                translate,
                formatCryptoAmount = (amount: string) => amount,
            } = this.options.context as EarnFormContext;

            if (!value || maxStakeAmount === undefined) return true;

            if (new BigNumber(value).gt(maxStakeAmount)) {
                return this.createError({
                    message: translate('earn.earnAmountValidation.amountExceedsMax', {
                        maxAmount: formatCryptoAmount(maxStakeAmount),
                    }),
                });
            }

            return true;
        })
        .test('is-zero', 'Amount must be greater than 0.', function (value) {
            if (!value) return true;

            const { translate } = this.options.context as EarnFormContext;

            if (new BigNumber(value).isZero()) {
                return this.createError({
                    message: translate('earn.earnAmountValidation.amountIsZero'),
                });
            }

            return true;
        })
        .test(
            'is-higher-than-balance',
            "You don't have enough balance to stake this amount.",
            function (value) {
                const { availableBalance, translate } = this.options.context as EarnFormContext;

                if (!value || !availableBalance) return true;

                if (new BigNumber(value).gt(availableBalance)) {
                    return this.createError({
                        message: translate('earn.stakingFormScreen.validation.insufficientBalance'),
                    });
                }

                return true;
            },
        )
        .test(
            'fee-buffer-reserve',
            'Not enough funds left after we reserve for withdrawal fees.',
            function (value) {
                const { maxAmount, translate } = this.options.context as EarnFormContext;

                if (!value || maxAmount === undefined) return true;

                if (new BigNumber(value).gt(maxAmount)) {
                    return this.createError({
                        message: translate('earn.stakingFormScreen.validation.feeBufferReserve'),
                    });
                }

                return true;
            },
        )
        .test('too-many-decimals', 'Too many decimals.', function (value) {
            const { decimals = 8, translate } = this.options.context as EarnFormContext;

            if (!isDecimalsValid(value, decimals)) {
                return this.createError({
                    message: translate('earn.earnAmountValidation.tooManyDecimals'),
                });
            }

            return true;
        }),
    fiat: yup.string(),
});

export type EarnFormValues = yup.InferType<typeof earnFormValidationSchema>;
