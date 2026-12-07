import { type CSSProperties } from 'react';

import { Translation } from '@suite/intl';
import { truncateCryptoAmount } from '@suite-common/formatters';
import {
    asAmountSubunit,
    asAmountUnit,
    subunitsToUnits,
    unitsToSubunits,
} from '@suite-common/wallet-utils';
import { type FractionButtonProps } from '@trezor/components';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { typographyStylesBase } from '@trezor/theme';
import { BigNumber, clamp } from '@trezor/utils';

import { type TradingUseFormActionsReturnProps } from '#src/types/trading/tradingForm';

export const TRADING_AMOUNT_PLACEHOLDER = '0.0';

const {
    fontSize: maxFontSize,
    lineHeight,
    fontWeight,
    letterSpacing,
} = typographyStylesBase['headline-md'];

export const TRADING_AMOUNT_HEIGHT = lineHeight;
export const TRADING_AMOUNT_SKELETON_WIDTH = 120;
export const TRADING_BASE_CURRENCY_SKELETON_WIDTH = 60;

const FULL_SIZE_AMOUNT_LENGTH = 12;
const MIN_AMOUNT_FONT_SIZE = Math.ceil(maxFontSize / 2);

export const getTradingAmountInputStyle = (displayValue: string): CSSProperties => {
    const scaledFontSize = clamp(
        Math.floor((maxFontSize * FULL_SIZE_AMOUNT_LENGTH) / displayValue.length),
        MIN_AMOUNT_FONT_SIZE,
        maxFontSize,
    );

    return {
        fontSize: scaledFontSize,
        lineHeight: `${lineHeight}px`,
        height: TRADING_AMOUNT_HEIGHT,
        fontWeight,
        letterSpacing,
        fontFeatureSettings: 'normal',
    };
};

export type FormPercentButtonValue = '10%' | '25%' | '50%' | 'max';

export type FractionButtonWithPercentValue = FractionButtonProps & {
    percentValue: FormPercentButtonValue;
};

export const generateFractionButtons = (
    helpers: TradingUseFormActionsReturnProps,
): FractionButtonWithPercentValue[] => [
    {
        id: 'TR_FRACTION_BUTTONS_25_PERCENT',
        children: <Translation id="TR_FRACTION_BUTTONS_25_PERCENT" />,
        isDisabled: helpers.isBalanceZero,
        percentValue: '25%',
        onClick: () => helpers.setRatioAmount(4),
    },
    {
        id: 'TR_FRACTION_BUTTONS_50_PERCENT',
        children: <Translation id="TR_FRACTION_BUTTONS_50_PERCENT" />,
        isDisabled: helpers.isBalanceZero,
        percentValue: '50%',
        onClick: () => helpers.setRatioAmount(2),
    },
    {
        id: 'TR_FRACTION_BUTTONS_MAX',
        children: <Translation id="TR_FRACTION_BUTTONS_MAX" />,
        percentValue: 'max',
        onClick: () => helpers.setAllAmount(),
    },
];

type GetPayAmountInFormUnitParams = {
    amount: string;
    decimals: number;
    shouldSendInSats: boolean | undefined;
};

export const getPayAmountInFormUnit = ({
    amount,
    decimals,
    shouldSendInSats,
}: GetPayAmountInFormUnitParams) => {
    const value = new BigNumber(amount);

    if (value.isNaN()) {
        return undefined;
    }

    const truncatedValue = truncateCryptoAmount(value, decimals);

    return shouldSendInSats
        ? unitsToSubunits({
              value: asAmountUnit(truncatedValue),
              symbol: asNetworkSymbol('btc'),
          }).toFixed()
        : truncatedValue.toFixed();
};

type GetPayAmountFromFiatRatesParams = {
    amount: string;
    sendRate: number | undefined;
    receiveRate: number | undefined;
    isAmountInSats: boolean | undefined;
};

export const getPayAmountFromFiatRates = ({
    amount,
    sendRate,
    receiveRate,
    isAmountInSats,
}: GetPayAmountFromFiatRatesParams) => {
    const value = new BigNumber(amount);

    if (value.isNaN() || !sendRate || !receiveRate) {
        return undefined;
    }

    const amountInUnits = isAmountInSats
        ? subunitsToUnits({ value: asAmountSubunit(value), symbol: asNetworkSymbol('btc') })
        : value;

    return amountInUnits.times(sendRate).div(receiveRate).toFixed();
};
