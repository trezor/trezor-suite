import { type TokenSymbol } from '@suite-common/tokens';
import { getNetworkDisplaySymbol, isNetworkSymbol } from '@suite-common/wallet-config';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { yup } from '@suite-native/forms';
import { type TradingFormContext } from '@suite-native/trading-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

// Yup uses the test name as the error type
const amountLimitTestNames = {
    fiatMin: 'fiat-min',
    fiatMax: 'fiat-max',
    sendCryptoMin: 'send-crypto-min',
    sendCryptoMax: 'send-crypto-max',
} as const;

// Amount limits come from the last quotes response and get stale once the amount changes,
// so they must not prevent fetching new quotes
export const isAmountLimitError = (type: unknown) =>
    Object.values(amountLimitTestNames).some(testName => testName === type);

export const getAmountLimitContext = ({
    options,
}: yup.TestContext<unknown>): Omit<TradingFormContext, 'currency'> & {
    currency: string;
} => {
    const context = options.context as TradingFormContext;

    return {
        ...context,
        currency: context.currency ?? 'unknown',
    };
};

type FormatCryptoAmountParams = Pick<
    TradingFormContext,
    'contractAddress' | 'CryptoAmountFormatter'
> & {
    amount: string;
    symbol: string;
};

export const formatCryptoAmount = ({
    amount,
    symbol,
    contractAddress,
    CryptoAmountFormatter,
}: FormatCryptoAmountParams) =>
    CryptoAmountFormatter.format(amount, {
        symbol:
            !contractAddress && isNetworkSymbol(symbol.toLowerCase())
                ? (symbol.toLowerCase() as NetworkSymbol)
                : (symbol as NetworkSymbol | TokenSymbol),
        isBalance: true,
    });

export const fiatAmountInputValidationSchema = yup
    .number()
    // This (untranslated) error will be hopefully never displayed to user,
    // but let's keep it here just to be safe
    .typeError('Invalid number')
    .min(0, 'Invalid value')
    .test(amountLimitTestNames.fiatMin, (value, testContext) => {
        const { currency, minFiat, translate, FiatAmountFormatter } =
            getAmountLimitContext(testContext);

        if (value === undefined || minFiat === undefined || value >= parseFloat(minFiat)) {
            return true;
        }

        return testContext.createError({
            message: translate('moduleTrading.validators.min', {
                min: FiatAmountFormatter.format(asBaseCurrencyAmount(new BigNumber(minFiat)), {
                    currency,
                }),
            }),
        });
    })
    .test(amountLimitTestNames.fiatMax, (value, testContext) => {
        const { currency, maxFiat, translate, FiatAmountFormatter } =
            getAmountLimitContext(testContext);

        if (value === undefined || maxFiat === undefined || value <= parseFloat(maxFiat)) {
            return true;
        }

        return testContext.createError({
            message: translate('moduleTrading.validators.max', {
                max: FiatAmountFormatter.format(asBaseCurrencyAmount(new BigNumber(maxFiat)), {
                    currency,
                }),
            }),
        });
    });

export const sendCryptoAmountValidationSchema = yup
    .number()
    // This (untranslated) error will be hopefully never displayed to user,
    // but let's keep it here just to be safe
    .typeError('Invalid number')
    .min(0, 'Invalid value')
    // Before the limits, so the field shows the balance error and it blocks quotes
    .test('send-crypto-balance', (value, testContext) => {
        const {
            balance,
            translate,
            convertNumberToBaseUnit,
            sendAssetSymbol,
            sendNetworkSymbol,
            maxSpendableAmount,
        } = getAmountLimitContext(testContext);

        if (sendAssetSymbol === undefined || sendNetworkSymbol === undefined) {
            return true;
        }

        const convertedValue = convertNumberToBaseUnit(value, sendNetworkSymbol);

        if (convertedValue === undefined || convertedValue === 0 || balance === undefined) {
            return true;
        }

        if (convertedValue > parseFloat(balance)) {
            return testContext.createError({
                type: 'insufficient-balance',
                message: translate('moduleTrading.validators.insufficientBalance'),
            });
        }

        // undefined means the max amount is unknown (still loading or its calculation
        // failed), there is nothing to validate against
        if (maxSpendableAmount === undefined) {
            return true;
        }

        if (convertedValue > parseFloat(maxSpendableAmount)) {
            return testContext.createError({
                type: 'network-reserve',
                message: translate('moduleTrading.validators.networkReserve', {
                    displaySymbol: getNetworkDisplaySymbol(sendNetworkSymbol),
                }),
            });
        }

        return true;
    })
    .test(amountLimitTestNames.sendCryptoMin, (value, testContext) => {
        const {
            sendAssetSymbol,
            minCrypto,
            translate,
            CryptoAmountFormatter,
            convertNumberToBaseUnit,
            sendNetworkSymbol,
            contractAddress,
        } = getAmountLimitContext(testContext);
        if (sendAssetSymbol === undefined || sendNetworkSymbol === undefined) {
            return true;
        }

        const convertedValue = convertNumberToBaseUnit(value, sendNetworkSymbol);

        if (
            convertedValue === undefined ||
            minCrypto === undefined ||
            convertedValue >= parseFloat(minCrypto)
        ) {
            return true;
        }

        return testContext.createError({
            message: translate('moduleTrading.validators.min', {
                min: formatCryptoAmount({
                    amount: minCrypto,
                    symbol: sendAssetSymbol,
                    contractAddress,
                    CryptoAmountFormatter,
                }),
            }),
        });
    })
    .test(amountLimitTestNames.sendCryptoMax, (value, testContext) => {
        const {
            sendAssetSymbol,
            maxCrypto,
            translate,
            CryptoAmountFormatter,
            convertNumberToBaseUnit,
            sendNetworkSymbol,
            contractAddress,
        } = getAmountLimitContext(testContext);
        if (sendAssetSymbol === undefined || sendNetworkSymbol === undefined) {
            return true;
        }

        const convertedValue = convertNumberToBaseUnit(value, sendNetworkSymbol);

        if (
            convertedValue === undefined ||
            maxCrypto === undefined ||
            convertedValue <= parseFloat(maxCrypto)
        ) {
            return true;
        }

        return testContext.createError({
            message: translate('moduleTrading.validators.max', {
                max: formatCryptoAmount({
                    amount: maxCrypto,
                    symbol: sendAssetSymbol,
                    contractAddress,
                    CryptoAmountFormatter,
                }),
            }),
        });
    });
