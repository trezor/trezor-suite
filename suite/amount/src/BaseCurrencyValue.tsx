import { type JSX, type ReactElement } from 'react';
import { useSelector } from 'react-redux';

import type { FormatNumberOptions } from '@formatjs/intl';
import styled from 'styled-components';

import { HiddenPlaceholder, type HiddenPlaceholderProps } from '@suite/discreet-mode';
import { selectShouldAnimateLoadingSkeleton } from '@suite/ui-animations';
import { useFormatters } from '@suite-common/formatters';
import {
    type CoinDefinitionsDataRootState,
    selectIsSpecificCoinDefinitionKnown,
} from '@suite-common/token-definitions';
import { type TokenAddress } from '@suite-common/tokens';
import { CONTRACT_ADDRESS_FOR_NATIVE_TOKEN } from '@suite-common/trading';
import {
    type FiatRatesRootState,
    type WalletSettingsRootState,
    selectBaseCurrency,
    selectFiatRateByAsset,
} from '@suite-common/wallet-core';
import { type RateTypeWithoutHistoric, asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { type AmountUnit, toFiatCurrency } from '@suite-common/wallet-utils';
import { Skeleton } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

// Do NOT use any prop from <HiddenPlaceholderProps>, its here just to fix types
const SameWidthNums = styled.span<HiddenPlaceholderProps>`
    font-variant-numeric: tabular-nums;
`;

interface Params {
    value: JSX.Element | null;
    rate: JSX.Element | null;
    timestamp: number | null;
}

export type BaseCurrencyValueProps = {
    amount: string | AmountUnit; // Todo: remove `string` only for back compatibility
    symbol: NetworkSymbol;
    tokenAddress?: TokenAddress;
    historicRate?: number;
    useHistoricRate?: boolean;
    children?: (props: Params) => ReactElement | null;
    showApproximationIndicator?: boolean;
    disableHiddenPlaceholder?: boolean;
    fiatAmountFormatterOptions?: FormatNumberOptions;
    fiatRateFormatterOptions?: FormatNumberOptions;
    shouldConvert?: boolean;
    showLoadingSkeleton?: boolean;
    className?: string;
    'data-testid'?: string;
    isLoading?: boolean;
    rateType?: RateTypeWithoutHistoric;
};

/**
 * If used without children prop it returns a value of a crypto assets in fiat currency.
 * If prop `fiatCurrency` is not specified, the currency is read from suite settings.
 * null is returned if there was some problem with conversion (e.g., missing rates)
 *
 * If `symbol` is not NetworkSymbol (necessary to type forcing), it will handle that case as well.
 *
 * Advanced usage is with passing a function as a children's prop.
 * The function will be called (and rendered) with 1 object param: {fiatValue, fiatRateValue, fiatRateTimestamp}.
 *
 *  In case of a custom source of fiat rates returned timestamp is always null;
 * @param {BaseCurrencyValueProps} { amount, symbol, fiatCurrency, ...props }
 * @returns
 */
export const BaseCurrencyValue = ({
    children,
    amount, // expects a value in full units (BTC not sats)
    className,
    'data-testid': dataTestId,
    symbol,
    tokenAddress,
    historicRate,
    useHistoricRate,
    showApproximationIndicator,
    disableHiddenPlaceholder,
    fiatAmountFormatterOptions,
    fiatRateFormatterOptions,
    shouldConvert = true,
    showLoadingSkeleton,
    isLoading,
    rateType,
}: BaseCurrencyValueProps) => {
    const shouldAnimate = useSelector(selectShouldAnimateLoadingSkeleton);
    const isNativeToken = !tokenAddress || tokenAddress === CONTRACT_ADDRESS_FOR_NATIVE_TOKEN;
    const resolvedTokenAddress = isNativeToken ? undefined : tokenAddress;
    const baseCurrencyCode = useSelector(selectBaseCurrency);
    // A number stays equal across fetches with the same price; historic values skip the current rate.
    const rate = useSelector((state: FiatRatesRootState & WalletSettingsRootState) =>
        useHistoricRate
            ? historicRate
            : selectFiatRateByAsset(state, symbol, resolvedTokenAddress, rateType)?.rate,
    );
    // Read the fetch status only where it is shown, so other fetches don't re-render this.
    const isRateLoading = useSelector(
        (state: FiatRatesRootState & WalletSettingsRootState) =>
            !!showLoadingSkeleton &&
            !!selectFiatRateByAsset(state, symbol, resolvedTokenAddress, rateType)?.isLoading,
    );
    const hasRateError = useSelector(
        (state: FiatRatesRootState & WalletSettingsRootState) =>
            !!showLoadingSkeleton &&
            !!selectFiatRateByAsset(state, symbol, resolvedTokenAddress, rateType)?.error,
    );
    const lastTickerTimestamp = useSelector(
        (state: FiatRatesRootState & WalletSettingsRootState) =>
            children && !historicRate
                ? selectFiatRateByAsset(state, symbol, resolvedTokenAddress, rateType)
                      ?.lastTickerTimestamp
                : undefined,
    );

    const { BaseCurrencyAmountFormatter } = useFormatters();

    // In case `shouldConvert === true` the `amount` is the Crypto-Value and will be converted.
    // However, in case `shouldConvert === false`, the `amount` is already converted BaseCurrency (Fiat) value.
    const value = shouldConvert
        ? toFiatCurrency({ amount, rate })
        : asBaseCurrencyAmount(new BigNumber(amount));

    const WrapperComponent = disableHiddenPlaceholder ? SameWidthNums : HiddenPlaceholder;

    const isTokenKnown = useSelector((state: CoinDefinitionsDataRootState) =>
        selectIsSpecificCoinDefinitionKnown(state, symbol, tokenAddress || ('' as TokenAddress)),
    );

    const isZeroAmount = new BigNumber(amount ?? 0).isZero();

    const isLoadingSkeletonVisible =
        showLoadingSkeleton &&
        isTokenKnown &&
        !isZeroAmount &&
        !hasRateError &&
        (isRateLoading || isLoading);

    if (isLoadingSkeletonVisible) {
        return <Skeleton animate={shouldAnimate} />;
    }

    if (value) {
        const fiatValueComponent = (
            <WrapperComponent className={className} data-testid={dataTestId}>
                {showApproximationIndicator && <>≈&nbsp;</>}
                <BaseCurrencyAmountFormatter
                    currency={baseCurrencyCode.toUpperCase()}
                    value={value}
                    {...fiatAmountFormatterOptions}
                />
            </WrapperComponent>
        );

        const fiatRateComponent = rate ? (
            <SameWidthNums>
                <BaseCurrencyAmountFormatter
                    currency={baseCurrencyCode}
                    value={asBaseCurrencyAmount(new BigNumber(rate))}
                    {...fiatRateFormatterOptions}
                />
            </SameWidthNums>
        ) : null;
        if (!children) return fiatValueComponent;

        return children({
            value: fiatValueComponent,
            rate: fiatRateComponent,
            timestamp: lastTickerTimestamp ?? null,
        });
    }
    if (!children) return null;

    return children({ value: null, rate: null, timestamp: null });
};
