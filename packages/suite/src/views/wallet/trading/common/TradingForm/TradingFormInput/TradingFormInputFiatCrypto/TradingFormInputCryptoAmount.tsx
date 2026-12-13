import { useCallback, useEffect, useMemo, useRef } from 'react';
import { type FieldErrors, type UseFormReturn, useWatch } from 'react-hook-form';

import { useTheme } from 'styled-components';

import { useTranslation } from '@suite/intl';
import { selectLanguage } from '@suite/settings';
import { truncateCryptoAmount, useFormatters } from '@suite-common/formatters';
import {
    TRADING_FORM_AMOUNT_INPUT_SOURCE,
    TRADING_FORM_AMOUNT_IN_CRYPTO,
    TRADING_FORM_OUTPUT_AMOUNT,
    TRADING_FORM_OUTPUT_MAX,
    TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT,
    type TradingBuyFormProps,
    getNetworkDecimalsWithFallback,
    selectTradingComposedTransactionInfo,
    selectTradingSendAccount,
    useTradingUtils,
} from '@suite-common/trading';
import {
    AMOUNT_MAX_LENGTH,
    selectAccountByKey,
    selectIsNetworkReserveEnabled,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { asAmountUnit, unitsToSubunits } from '@suite-common/wallet-utils';
import { Skeleton } from '@trezor/components';
import { NumberInput } from '@trezor/product-components';
import { BigNumber } from '@trezor/utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useTradingAssetDecimals } from '#src/hooks/wallet/trading/form/common/useTradingAssetDecimals';
import { useTradingFormContext } from '#src/hooks/wallet/trading/form/useTradingCommonForm';
import {
    type TradingAllFormProps,
    type TradingFormInputFiatCryptoProps,
    type TradingSellExchangeFormProps,
} from '#src/types/trading/tradingForm';
import {
    isTradingBuyContext,
    isTradingExchangeOrSellContext,
    isTradingSellContext,
} from '#src/utils/wallet/trading/tradingTypingUtils';
import { getFeeInUnits } from '#src/utils/wallet/trading/tradingUtils';
import { useTradingQuoteAmounts } from '#src/views/wallet/trading/common/hooks/useTradingQuoteAmounts';
import { useTradingSelectedQuote } from '#src/views/wallet/trading/common/hooks/useTradingSelectedQuote';

import { TradingFormInputAmountPlaceholder } from './TradingFormInputAmountPlaceholder';
import { getCryptoInputRules, isTradingAmountLimitError } from './tradingFormInputFiatCryptoRules';
import {
    TRADING_AMOUNT_HEIGHT,
    TRADING_AMOUNT_PLACEHOLDER,
    TRADING_AMOUNT_SKELETON_WIDTH,
    getTradingAmountInputStyle,
} from '../../tradingFormInputsUtils';

type TradingFormInputCryptoAmountProps = TradingFormInputFiatCryptoProps & {
    isInSats?: boolean;
};

type TradingFormInputCryptoAmountContentProps = TradingFormInputCryptoAmountProps & {
    validationAccount: Account;
};

const TradingFormInputCryptoAmountContent = ({
    validationAccount,
    cryptoInputName,
    fiatInputName,
    cryptoSelectName,
    isInSats = false,
}: TradingFormInputCryptoAmountContentProps) => {
    // React Compiler: `getValues` keeps one identity for the form's whole life, so a compiled
    // render-time read of it freezes on the first render. Remove once these reads move to
    // `useWatch` or out of render.
    'use no memo';

    const { translationString } = useTranslation();
    const theme = useTheme();
    const { CryptoAmountFormatter } = useFormatters();
    const { cryptoIdToSymbolAndContractAddress } = useTradingUtils();
    const { getAssetDecimals } = useTradingAssetDecimals();
    const locale = useSelector(selectLanguage);
    const isNetworkReserveEnabled = useSelector(selectIsNetworkReserveEnabled);
    const composedTransactionInfo = useSelector(selectTradingComposedTransactionInfo);

    const context = useTradingFormContext();
    const { type, amountLimits, network } = context;
    const {
        control,
        formState: { errors },
        getValues,
        getFieldState,
        setValue,
        trigger,
        clearErrors,
    } = context as UseFormReturn<TradingAllFormProps>;

    const amountInCrypto = useWatch({ control, name: TRADING_FORM_AMOUNT_IN_CRYPTO });

    const isBuyContext = isTradingBuyContext(context);
    const isExchangeOrSellContext = isTradingExchangeOrSellContext(context);
    const setFractionButton = isExchangeOrSellContext
        ? context.form.helpers.setFractionButton
        : undefined;
    const setShowReserveBanner = isExchangeOrSellContext ? context.setShowReserveBanner : undefined;
    const composeRequest = isTradingSellContext(context) ? context.composeRequest : undefined;

    const cryptoSelect = useWatch({ control, name: cryptoSelectName });
    const isSendAssetMissing = isExchangeOrSellContext && !cryptoSelect;
    const outputToken = getValues('outputs')?.[0]?.token;
    const { contractAddress } = cryptoIdToSymbolAndContractAddress(cryptoSelect?.id);
    const decimals = isBuyContext
        ? getNetworkDecimalsWithFallback(network?.symbol)
        : getAssetDecimals({
              accountKey: getValues(TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT)?.accountKey,
              cryptoId: cryptoSelect?.id,
          });
    const feeInUnits = isExchangeOrSellContext
        ? getFeeInUnits({
              symbol: validationAccount.symbol,
              composedLevels: context.composedLevels,
              selectedFee: composedTransactionInfo?.selectedFee,
          })
        : undefined;
    const cryptoInputError =
        cryptoInputName === TRADING_FORM_OUTPUT_AMOUNT
            ? (errors as FieldErrors<TradingSellExchangeFormProps>)?.outputs?.[0]?.amount
            : (errors as FieldErrors<TradingBuyFormProps>).cryptoInput;
    const isNetworkReserveError =
        isExchangeOrSellContext && cryptoInputError?.type === 'networkReserve';

    const cryptoInputRules = useMemo(
        () =>
            isSendAssetMissing
                ? { validate: {} }
                : getCryptoInputRules({
                      isBuyContext,
                      translationString,
                      shouldSendInSats: isInSats,
                      decimals,
                      amountLimits,
                      formatter: CryptoAmountFormatter,
                      validationAccount,
                      outputToken,
                      isNetworkReserveEnabled,
                      contractAddress,
                      feeInUnits,
                  }),
        [
            isSendAssetMissing,
            isBuyContext,
            translationString,
            isInSats,
            decimals,
            amountLimits,
            CryptoAmountFormatter,
            validationAccount,
            outputToken,
            isNetworkReserveEnabled,
            contractAddress,
            feeInUnits,
        ],
    );

    const handleChange = useCallback(() => {
        setValue(TRADING_FORM_AMOUNT_INPUT_SOURCE, 'crypto');

        if (setFractionButton) {
            setValue(TRADING_FORM_OUTPUT_MAX, undefined, { shouldDirty: true });
            setFractionButton(undefined);
        }

        if (!getValues(TRADING_FORM_AMOUNT_IN_CRYPTO)) {
            setValue(TRADING_FORM_AMOUNT_IN_CRYPTO, true, { shouldDirty: true });
        }

        if (getValues(fiatInputName)) {
            setValue(fiatInputName, '', { shouldDirty: true });
        }

        clearErrors(fiatInputName);
    }, [setValue, getValues, setFractionButton, clearErrors, fiatInputName]);

    const selectedQuote = useTradingSelectedQuote(type);
    const quoteAmounts = useTradingQuoteAmounts(selectedQuote, type);
    const quoteCryptoAmount =
        quoteAmounts?.amountInCrypto === false ? quoteAmounts.receiveAmount : undefined;

    useEffect(() => {
        if (
            !quoteCryptoAmount ||
            getValues(TRADING_FORM_AMOUNT_IN_CRYPTO) ||
            !getValues(fiatInputName)
        ) {
            return;
        }

        const truncatedCryptoAmount = truncateCryptoAmount(
            new BigNumber(quoteCryptoAmount),
            decimals,
        );
        const filledAmount = isInSats
            ? unitsToSubunits({
                  value: asAmountUnit(truncatedCryptoAmount),
                  decimals,
              }).toFixed()
            : truncatedCryptoAmount.toFixed();

        if (filledAmount === getValues(cryptoInputName)) {
            return;
        }

        setValue(cryptoInputName, filledAmount, { shouldValidate: true, shouldDirty: true });
        composeRequest?.(TRADING_FORM_OUTPUT_AMOUNT);
    }, [
        quoteCryptoAmount,
        amountInCrypto,
        isInSats,
        decimals,
        cryptoInputName,
        fiatInputName,
        getValues,
        setValue,
        composeRequest,
    ]);

    useEffect(() => {
        setShowReserveBanner?.(isNetworkReserveError);
    }, [isNetworkReserveError, setShowReserveBanner]);

    const previousAmountLimitsRef = useRef(amountLimits);
    useEffect(() => {
        if (amountLimits === previousAmountLimitsRef.current) {
            return;
        }
        previousAmountLimitsRef.current = amountLimits;

        if (amountLimits || isTradingAmountLimitError(getFieldState(cryptoInputName).error?.type)) {
            trigger([cryptoInputName]);
        }
    }, [amountLimits, cryptoInputName, getFieldState, trigger]);

    const previousValidationAccountKeyRef = useRef(validationAccount.key);
    useEffect(() => {
        if (validationAccount.key === previousValidationAccountKeyRef.current) {
            return;
        }
        previousValidationAccountKeyRef.current = validationAccount.key;

        if (!getValues(TRADING_FORM_AMOUNT_IN_CRYPTO)) {
            return;
        }

        trigger([cryptoInputName]);
    }, [cryptoInputName, getValues, trigger, validationAccount.key]);

    const isDerivedAmountLoading =
        !amountInCrypto && !context.isAmountEmpty && context.form.state.isFormLoading;

    return (
        <NumberInput
            isClean
            placeholderColor="contentSecondary"
            flex="1"
            name={cryptoInputName}
            placeholder={TRADING_AMOUNT_PLACEHOLDER}
            style={displayValue => ({
                ...getTradingAmountInputStyle(displayValue),
                color: cryptoInputError ? theme.contentCritical : undefined,
                visibility: isDerivedAmountLoading ? 'hidden' : undefined,
            })}
            leftContent={
                isDerivedAmountLoading ? (
                    <Skeleton
                        animate
                        width={TRADING_AMOUNT_SKELETON_WIDTH}
                        height={TRADING_AMOUNT_HEIGHT}
                    />
                ) : undefined
            }
            locale={locale}
            onChange={handleChange}
            hasError={!!cryptoInputError}
            isDisabled={isDerivedAmountLoading}
            control={control}
            rules={cryptoInputRules}
            maxLength={AMOUNT_MAX_LENGTH}
            data-testid="@trading/form/crypto-input"
        />
    );
};

export const TradingFormInputCryptoAmount = (props: TradingFormInputCryptoAmountProps) => {
    const context = useTradingFormContext();
    const { control } = context as UseFormReturn<TradingAllFormProps>;

    const sendCryptoSelect = useWatch({
        control,
        name: TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT,
    });
    const selectedSendAccount = useSelector(state =>
        selectAccountByKey(state, sendCryptoSelect?.accountKey),
    );
    const sendAccount = useSelector(state => selectTradingSendAccount(state, context.type));
    const validationAccount = selectedSendAccount ?? sendAccount;

    if (!validationAccount) {
        return <TradingFormInputAmountPlaceholder name={props.cryptoInputName} />;
    }

    return <TradingFormInputCryptoAmountContent validationAccount={validationAccount} {...props} />;
};
