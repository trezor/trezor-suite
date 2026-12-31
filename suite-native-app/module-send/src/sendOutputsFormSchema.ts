import { isAddressDeprecated } from '@suite-common/address';
import { type AddressValidator, type NamedAddressSupport } from '@suite-common/networks';
import { getDisplaySymbol, getNetworkType } from '@suite-common/wallet-config';
import { U_INT_32 } from '@suite-common/wallet-constants';
import { type FeeInfo } from '@suite-common/wallet-types';
import {
    formatNetworkAmount,
    isAmountWithinNetworkReserve,
    isDecimalsValid,
} from '@suite-common/wallet-utils';
import { yup } from '@suite-native/forms';
import { type FeeLevelsMaxAmount } from '@suite-native/transaction-management';
import { type Output } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { SOLANA_MEMO_MAX_BYTES } from '@trezor/network-solana/constants';
import { STELLAR_TEXT_MEMO_MAX_BYTES } from '@trezor/network-stellar/constants';
import { BigNumber, isNotNullOrUndefined } from '@trezor/utils';

export type SendFormFormContext = {
    addressValidator?: AddressValidator;
    symbol?: NetworkSymbol;
    availableBalance?: string;
    networkFeeInfo?: FeeInfo;
    isValueInSats?: boolean;
    isTokenFlow?: boolean;
    maxSendAmountByFeeLevel?: FeeLevelsMaxAmount;
    decimals?: number;
    accountDescriptor?: string;
    nativeCurrencyAvailableBalance?: string;
    networkReserve?: string;
    rippleReserve?: string;
    /** What the recipient network can do with names, owned by its network module. */
    namedAddress?: NamedAddressSupport;
    /**
     * Read at validation time, so a `trigger()` right after the write sees it without a re-render.
     */
    recipientComposeErrorRef?: { current?: RecipientComposeError };
};

/** A recipient condition the last compose rejected the output for. */
export type RecipientComposeError = {
    address: string;
    message: string;
    /** Set when the error depends on the amount: amounts at or above it pass. */
    minAmount?: string;
};

const isAmountDust = (amount: string, context?: SendFormFormContext) => {
    if (!amount || !context) {
        return false;
    }

    const { symbol, networkFeeInfo, isValueInSats } = context;

    if (!symbol || !networkFeeInfo) {
        return false;
    }

    const amountBigNumber = new BigNumber(amount);
    const rawDust = networkFeeInfo.dustLimit?.toString();

    const dustThreshold =
        rawDust && (isValueInSats ? rawDust : formatNetworkAmount(rawDust, symbol));

    if (!dustThreshold) {
        return false;
    }

    return amountBigNumber.lt(dustThreshold);
};

const getFeeAdjustedMaxSendAmount = (maxSendAmountByFeeLevel: FeeLevelsMaxAmount) => {
    const maxSendAmounts = Object.values(maxSendAmountByFeeLevel).filter(isNotNullOrUndefined);

    return maxSendAmounts.length > 0 ? BigNumber.max(...maxSendAmounts).toFixed() : undefined;
};

type HasSufficientBalanceParams = {
    amount: string;
    context?: SendFormFormContext;
};

const hasSufficientBalance = ({ amount, context }: HasSufficientBalanceParams): boolean => {
    if (!amount || !context) {
        return true;
    }

    const { symbol, availableBalance, isTokenFlow, isValueInSats, maxSendAmountByFeeLevel } =
        context;
    const amountBigNumber = new BigNumber(amount);

    if (isTokenFlow) {
        return !availableBalance || amountBigNumber.lte(availableBalance);
    }

    const feeAdjustedMaxSendAmount =
        maxSendAmountByFeeLevel && getFeeAdjustedMaxSendAmount(maxSendAmountByFeeLevel);

    if (feeAdjustedMaxSendAmount) {
        return amountBigNumber.lte(feeAdjustedMaxSendAmount);
    }

    // When fees are unavailable, validate only against the available balance. Fee UI handles the
    // missing fee information, and review remains blocked until composition produces a final
    // transaction.
    if (!availableBalance || !symbol) return true;

    const availableBalanceInFormUnits = isValueInSats
        ? availableBalance
        : formatNetworkAmount(availableBalance, symbol);

    return amountBigNumber.lte(availableBalanceInFormUnits);
};

const hasSufficientNativeCurrencyForTokenFee = (context?: SendFormFormContext): boolean => {
    if (!context) {
        return true;
    }

    const { symbol, networkFeeInfo, nativeCurrencyAvailableBalance, isTokenFlow } = context;

    if (!isTokenFlow) {
        return true;
    }
    if (!symbol || !networkFeeInfo?.levels.length || !nativeCurrencyAvailableBalance) {
        return true;
    }

    const nativeCurrencyBalance = new BigNumber(nativeCurrencyAvailableBalance);

    return nativeCurrencyBalance.gt(networkFeeInfo.minFee);
};

const outputSchema = yup.object({
    address: yup
        .string()
        .required()
        .test(
            'is-invalid-address',
            'The address format is incorrect.',
            (value, { options: { context } }: yup.TestContext<SendFormFormContext>) => {
                if (!value || !context) {
                    return false;
                }
                const { addressValidator, symbol, namedAddress } = context;

                if (!addressValidator || !symbol) return false;

                // A named input (e.g. ENS) is not an address, so the format check would always
                // fail it. `is-name-resolved` gates it on the address it resolved to instead.
                if (namedAddress?.isSupported && namedAddress.isNameLike(value)) {
                    return true;
                }

                return (
                    addressValidator.isAddressValid(symbol, value) &&
                    !isAddressDeprecated({ addressValidator, address: value, symbol }) &&
                    // e.g. uppercase bech32 is valid but not accepted by Trezor
                    addressValidator.autocorrectAddress(symbol, value).type === 'unchanged'
                );
            },
        )
        .test(
            'is-name-resolved',
            'Could not resolve name. Check that the name is correct.',
            function (value, { options: { context } }: yup.TestContext<SendFormFormContext>) {
                const { addressValidator, symbol, namedAddress } = context ?? {};

                if (!value || !addressValidator || !symbol) return true;
                if (!namedAddress?.isSupported) return true;
                if (!namedAddress.isNameLike(value)) return true;

                const { resolvedAddress } = this.parent as { resolvedAddress?: string };

                // `undefined` means the resolution has not settled yet, so there is nothing to
                // fail on. Submission is blocked meanwhile by the send screen, not here — erroring
                // while a name is still resolving would flash on every keystroke.
                if (resolvedAddress === undefined) return true;

                return addressValidator.isAddressValid(symbol, resolvedAddress);
            },
        )
        .test(
            'ripple-is-sending-to-self',
            'Can`t send to myself.',
            (value, { options: { context } }: yup.TestContext<SendFormFormContext>) => {
                const { symbol, accountDescriptor } = context!;
                if (!symbol || !accountDescriptor) return true;

                if (getNetworkType(symbol) !== 'ripple') return true;

                return value !== accountDescriptor;
            },
        )
        .test(
            'tron-is-sending-to-self',
            'Can`t send to myself.',
            (value, { options: { context } }: yup.TestContext<SendFormFormContext>) => {
                const { symbol, accountDescriptor, isTokenFlow } = context!;
                if (!symbol || !accountDescriptor) return true;

                if (getNetworkType(symbol) !== 'tron') return true;
                if (isTokenFlow) return true;

                return value !== accountDescriptor;
            },
        ),
    amount: yup
        .string()
        .required('Amount is required.')
        .matches(/^\d*\.?\d+$/, 'Invalid decimal value.')
        .test(
            'is-dust-amount',
            'The value is lower than the dust limit.',
            (value, { options: { context } }: yup.TestContext<SendFormFormContext>) =>
                !isAmountDust(value, context),
        )
        .test(
            'is-higher-than-balance',
            'You don’t have enough balance to send this amount.',
            (value, { options: { context } }: yup.TestContext<SendFormFormContext>) =>
                hasSufficientBalance({ amount: value, context }),
        )
        .test(
            'ripple-higher-than-reserve',
            'Amount is above the required unspendable reserve',
            function (value, { options: { context } }: yup.TestContext<SendFormFormContext>) {
                const { symbol, availableBalance, maxSendAmountByFeeLevel, rippleReserve } =
                    context!;

                if (!availableBalance || !symbol || getNetworkType(symbol) !== 'ripple')
                    return true;

                const amountBigNumber = new BigNumber(value);

                if (
                    maxSendAmountByFeeLevel?.normal &&
                    amountBigNumber.gt(
                        formatNetworkAmount(
                            // The available balance already excludes the Ripple reserve.
                            availableBalance,
                            symbol,
                        ),
                    )
                ) {
                    const displaySymbol = getDisplaySymbol(symbol);

                    return this.createError({
                        message: `Amount is above the required unspendable reserve${rippleReserve ? ` (${rippleReserve} ${displaySymbol})` : ''}`,
                    });
                }

                return true;
            },
        )
        .test(
            'has-enough-balance-for-fees',
            `Insufficient balance to cover the transaction fees.`,
            (_, { options: { context } }: yup.TestContext<SendFormFormContext>) =>
                hasSufficientNativeCurrencyForTokenFee(context),
        )
        .test(
            'network-reserve',
            'Not enough funds remaining after reserving network fees',
            (value, { options: { context } }: yup.TestContext<SendFormFormContext>) => {
                if (!value || !context) return true;

                const {
                    symbol,
                    availableBalance,
                    networkReserve,
                    isTokenFlow,
                    maxSendAmountByFeeLevel,
                } = context;

                if (!symbol || !availableBalance || !networkReserve || isTokenFlow) return true;

                const availableBalanceInFormUnits = formatNetworkAmount(availableBalance, symbol);
                if (new BigNumber(value).gt(availableBalanceInFormUnits)) return true;

                const maxSendAmount =
                    maxSendAmountByFeeLevel && getFeeAdjustedMaxSendAmount(maxSendAmountByFeeLevel);

                if (!maxSendAmount) return true;

                const feeAndReserveAmount = new BigNumber(availableBalanceInFormUnits)
                    .minus(maxSendAmount)
                    .toString();

                return isAmountWithinNetworkReserve({
                    reserve: feeAndReserveAmount,
                    balance: availableBalanceInFormUnits,
                    amount: value,
                });
            },
        )
        .test(
            'too-many-decimals',
            'Too many decimals.',
            (value, { options: { context } }: yup.TestContext<SendFormFormContext>) => {
                const { decimals = 8, isValueInSats } = context!;

                return isDecimalsValid(value, isValueInSats ? 0 : decimals);
            },
        )
        // A manual setError would be wiped by the next revalidation, which re-mounts the fee
        // section and re-fetches fees in a loop. Checking the error against the current output
        // lets a corrected amount or recipient pass before the next compose lands.
        .test(
            'recipient-compose-error',
            '',
            (
                value,
                { parent, options: { context }, createError }: yup.TestContext<SendFormFormContext>,
            ) => {
                const composeError = context?.recipientComposeErrorRef?.current;

                if (!composeError || parent.address !== composeError.address) return true;
                if (composeError.minAmount && new BigNumber(value).gte(composeError.minAmount)) {
                    return true;
                }

                return createError({ message: composeError.message });
            },
        ),
    fiat: yup.string(),
    token: yup.string().required().nullable(),
    label: yup.string(),
    // Onchain address a named input resolved to. Written by `useResolvedAddress`, read by the
    // `is-name-resolved` test above and by composing/signing through the send form draft.
    resolvedAddress: yup.string(),
});

export type OutputsFormValues = yup.InferType<typeof outputSchema>;

// Must correspond with `suite-common/wallet-types/src/transaction.ts:Output` type.
// This hacky code is here to somehow enforce it.
((_: Omit<Output, 'type' | 'currency' | 'fiat'> & { fiat?: string }) => {})(
    {} as unknown as OutputsFormValues,
);

export const sendOutputsFormValidationSchema = yup.object({
    outputs: yup.array(outputSchema).required(),
    transactionData: yup.string(),
    isDestinationTagEnabled: yup.boolean(),
    destinationTag: yup
        .string()
        .when('isDestinationTagEnabled', {
            is: true,
            then: schema => schema.required('Destination Tag is required'),
            otherwise: schema => schema.notRequired(),
        })
        .test(
            'is-destination-tag-a-number',
            'You can only use positive numbers for the destination tag.',
            (value, { options: { context } }: yup.TestContext<SendFormFormContext>) => {
                const { symbol } = context!;

                if (!symbol) return true;
                const networkType = getNetworkType(symbol);
                if (['solana', 'stellar', 'tron'].includes(networkType)) return true;

                if (!value) return true;

                if (!/^\d*$/.test(value)) return false;

                return true;
            },
        )
        .test(
            'is-destination-tag-required',
            'Destination tag was not set.',
            (
                value,
                {
                    options: { context },
                    schema: { isDestinationTagEnabled },
                }: yup.TestContext<SendFormFormContext>,
            ) => {
                const { symbol } = context!;

                if (!symbol) return true;
                const networkType = getNetworkType(symbol);
                if (
                    networkType !== 'ripple' &&
                    networkType !== 'stellar' &&
                    networkType !== 'solana'
                )
                    return true;

                // isDestinationTagEnabled is enabled, tag should be set
                if (!value && isDestinationTagEnabled) return false;

                return true;
            },
        )
        .test(
            'is-destination-tag-in-range',
            'Destination tag is too high.',
            (value, { options: { context } }: yup.TestContext<SendFormFormContext>) => {
                const { symbol } = context!;

                if (!symbol) return true;
                if (getNetworkType(symbol) !== 'ripple') return true;

                if (!value) return true;

                const numberValue = Number(value);

                if (numberValue > U_INT_32) {
                    return false;
                }

                return true;
            },
        )
        .test(
            'is-destination-tag-length-valid',
            'Destination tag is too long.',
            (value, { options: { context } }: yup.TestContext<SendFormFormContext>) => {
                const { symbol } = context!;

                if (!symbol) return true;
                const networkType = getNetworkType(symbol);
                if (networkType !== 'stellar' && networkType !== 'solana') return true;

                if (!value) return true;

                const destinationTagMaxLength = (() => {
                    switch (networkType) {
                        case 'stellar':
                            return STELLAR_TEXT_MEMO_MAX_BYTES;
                        case 'solana':
                            return SOLANA_MEMO_MAX_BYTES;
                        default:
                            throw new Error(`Unsupported network type: ${networkType}`);
                    }
                })();

                return value.length <= destinationTagMaxLength;
            },
        ),
    setMaxOutputId: yup.number(),
});

export type SendOutputsFormValues = yup.InferType<typeof sendOutputsFormValidationSchema>;
export type SendOutputFieldName = keyof SendOutputsFormValues['outputs'][number];
export type SendFieldName = keyof SendOutputsFormValues | SendOutputFieldName;
