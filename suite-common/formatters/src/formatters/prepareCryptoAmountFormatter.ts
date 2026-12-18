import { pipe } from '@mobily/ts-belt';

import { DISCREET_PLACEHOLDER } from '@suite-common/discreet-mode';
import { LANGUAGES, type Locale } from '@suite-common/locale';
import { type TokenSymbol } from '@suite-common/tokens';
import { getNetwork, getNetworkOptional, isNetworkSymbol } from '@suite-common/wallet-config';
import {
    convertAmountSubunitsToUnits,
    convertAmountUnitsToSubunits,
} from '@suite-common/wallet-utils';
import { PROTO } from '@trezor/connect';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber, localizeNumber } from '@trezor/utils';

import { makeFormatter } from '../makeFormatter';
import { type FormatterConfig } from '../types';
import { prepareDisplaySymbolFormatter } from './prepareDisplaySymbolFormatter';
import { formatCompactCryptoAmount, isMoneyLikeToken } from '../utils/formatCompactCryptoAmount';
import { truncateCryptoAmount } from '../utils/truncateCryptoAmount';

// Keeps the symbol from wrapping onto a separate (possibly hidden) line.
const NON_BREAKING_SPACE = '\u00A0';

export const joinAmountWithSymbol = (amount: string, symbol: string): string =>
    `${amount}${NON_BREAKING_SPACE}${symbol}`;

export type CryptoAmountFormatterInputValue = string;

export type CryptoAmountFormatterFormatStyle = 'exact' | 'compact-balance';

export type CryptoAmountFormatterDataContext = {
    symbol: NetworkSymbol | TokenSymbol;
    withSymbol?: boolean;
    isBalance?: boolean; // This enables the display in Sats if selected in settings // Todo: fix WTF naming
    maxDisplayedDecimals?: number;
    isEllipsisAppended?: boolean;
    smallestUnitsOverride?: boolean;
    formatStyle?: CryptoAmountFormatterFormatStyle;
    tokenDecimals?: number;
};

export const BASE_CRYPTO_MAX_DISPLAYED_DECIMALS = 8;

const DEFAULT_LOCALE: Locale = 'en-US';

const isLocale = (value: string): value is Locale => Object.hasOwn(LANGUAGES, value);

const getSafeLocale = (locale: string): Locale => (isLocale(locale) ? locale : DEFAULT_LOCALE);
type AppendEllipsisParams = {
    value: string;
    wasResultRounded: boolean;
    formatterContext: Partial<CryptoAmountFormatterDataContext>;
};

const appendEllipsis = ({
    value,
    wasResultRounded,
    formatterContext,
}: AppendEllipsisParams): string => {
    const { isEllipsisAppended = true } = formatterContext;

    if (wasResultRounded && isEllipsisAppended) {
        return `${value}…`;
    }

    return value;
};
type FormatExactCryptoAmountParams = {
    value: string;
    locale: Locale;
    formatterContext: Partial<CryptoAmountFormatterDataContext>;
};

const formatExactCryptoAmount = ({
    value,
    locale,
    formatterContext,
}: FormatExactCryptoAmountParams): string => {
    const { maxDisplayedDecimals = BASE_CRYPTO_MAX_DISPLAYED_DECIMALS } = formatterContext;
    const cryptoAmount = new BigNumber(value);
    const truncatedCryptoAmount = cryptoAmount.isFinite()
        ? truncateCryptoAmount(cryptoAmount, maxDisplayedDecimals)
        : cryptoAmount;

    const formattedValue = localizeNumber(truncatedCryptoAmount, locale, 0, maxDisplayedDecimals);

    const wasResultRounded =
        cryptoAmount.isFinite() && !cryptoAmount.isEqualTo(truncatedCryptoAmount);

    return appendEllipsis({ value: formattedValue, wasResultRounded, formatterContext });
};

type NormalizedCryptoAmount = {
    value: string;
    areSubunitsDisplayed: boolean;
};
type NormalizeCryptoAmountForDisplayParams = {
    value: string;
    config: FormatterConfig;
    formatterContext: Partial<CryptoAmountFormatterDataContext>;
};

const normalizeCryptoAmountForDisplay = ({
    value,
    config,
    formatterContext,
}: NormalizeCryptoAmountForDisplayParams): NormalizedCryptoAmount => {
    const { symbol, isBalance = false, smallestUnitsOverride } = formatterContext;
    const { bitcoinAmountUnit } = config;
    const decimals = getNetworkOptional(symbol)?.decimals ?? 0;

    const areAmountUnitsSupported =
        symbol && isNetworkSymbol(symbol)
            ? getNetwork(symbol)?.features.some(feature => feature === 'amount-unit') === true
            : false;

    if (smallestUnitsOverride === false) {
        return { value, areSubunitsDisplayed: false };
    }

    if (
        smallestUnitsOverride === true ||
        (isBalance && areAmountUnitsSupported && bitcoinAmountUnit === PROTO.AmountUnit.SATOSHI)
    ) {
        return {
            value: convertAmountUnitsToSubunits(value, decimals),
            areSubunitsDisplayed: true,
        };
    }

    // Non-balance values arrive in the smallest subunit, so convert them to main units
    // unless subunit display (e.g. sats) is enabled.
    if (
        !isBalance &&
        (bitcoinAmountUnit !== PROTO.AmountUnit.SATOSHI || !areAmountUnitsSupported)
    ) {
        return {
            value: convertAmountSubunitsToUnits(value, decimals),
            areSubunitsDisplayed: false,
        };
    }

    // A balance reaching this point is already in main units; anything else was kept in sats by the
    // branch above.
    return { value, areSubunitsDisplayed: !isBalance };
};
type FormatCryptoAmountForDisplayParams = {
    value: string;
    config: FormatterConfig;
    formatterContext: Partial<CryptoAmountFormatterDataContext>;
    areSubunitsDisplayed: boolean;
};

const formatCryptoAmountForDisplay = ({
    value,
    config,
    formatterContext,
    areSubunitsDisplayed,
}: FormatCryptoAmountForDisplayParams): string => {
    const { formatStyle = 'exact', tokenDecimals } = formatterContext;
    const locale = getSafeLocale(config.locale);

    switch (formatStyle) {
        case 'compact-balance':
            return formatCompactCryptoAmount({
                value,
                locale,
                isMoneyLike: isMoneyLikeToken(tokenDecimals),
                areSubunitsDisplayed,
            });
        case 'exact':
            return formatExactCryptoAmount({ value, locale, formatterContext });
        default:
            return exhaustive(formatStyle);
    }
};
type AppendSymbolParams = {
    value: string;
    config: FormatterConfig;
    formatterContext: Partial<CryptoAmountFormatterDataContext>;
};

const appendSymbol = ({ value, config, formatterContext }: AppendSymbolParams) => {
    const { symbol, smallestUnitsOverride, withSymbol = true } = formatterContext;

    if (!withSymbol) {
        return value;
    }

    const DisplaySymbolFormatter = prepareDisplaySymbolFormatter(config);
    const formattedSymbol =
        symbol && isNetworkSymbol(symbol)
            ? DisplaySymbolFormatter.format(symbol, {
                  areAmountUnitsEnabled: smallestUnitsOverride,
              })
            : symbol;

    return formattedSymbol ? joinAmountWithSymbol(value, formattedSymbol) : value;
};

export const prepareCryptoAmountFormatter = (config: FormatterConfig) =>
    makeFormatter<CryptoAmountFormatterInputValue, string, CryptoAmountFormatterDataContext>(
        (value, formatterContext, shouldRedactNumbers) => {
            if (shouldRedactNumbers) {
                // Unit conversion, truncation and localization cannot affect the fixed placeholder.
                // Skip numeric formatting so compact suffixes and ellipsis cannot reveal the amount.
                // Symbol formatting still respects BTC/sats settings and withSymbol.
                return appendSymbol({ value: DISCREET_PLACEHOLDER, config, formatterContext });
            }

            return pipe(
                normalizeCryptoAmountForDisplay({ value, config, formatterContext }),
                ({ value: normalizedAmount, areSubunitsDisplayed }) =>
                    formatCryptoAmountForDisplay({
                        value: normalizedAmount,
                        config,
                        formatterContext,
                        areSubunitsDisplayed,
                    }),
                formattedAmount =>
                    appendSymbol({ value: formattedAmount, config, formatterContext }),
            );
        },
        'CryptoAmountFormatter',
    );
