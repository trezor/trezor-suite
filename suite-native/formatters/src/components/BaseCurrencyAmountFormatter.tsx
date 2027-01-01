import React from 'react';

import { useFormatters } from '@suite-common/formatters';
import { type TokenAddress } from '@suite-common/tokens';
import { type BaseCurrencyAmount } from '@suite-common/wallet-types';
import { isTestnet } from '@suite-common/wallet-utils';
import { type TextProps } from '@suite-native/atoms';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { type DiscreetMode, type FormatterProps } from '../types';
import { DiscreetAmountText } from './DiscreetAmountText';
import { EmptyAmountSkeleton } from './EmptyAmountSkeleton';
import { EmptyAmountText } from './EmptyAmountText';
import { MissingFiatAmount } from './MissingFiatAmount';

type FiatAmountFormatterProps = FormatterProps<BaseCurrencyAmount | null> &
    TextProps & {
        symbol?: NetworkSymbol;
        tokenAddress?: TokenAddress;
        discreetMode?: DiscreetMode;
        isLoading?: boolean;
        maximumFractionDigits?: number;
    };

export const BaseCurrencyAmountFormatter = React.memo(
    ({
        symbol,
        tokenAddress,
        value,
        variant,
        discreetMode = 'auto',
        isLoading = false,
        maximumFractionDigits,
        ...otherProps
    }: FiatAmountFormatterProps) => {
        const formatters = useFormatters();

        if (!!symbol && isTestnet(symbol)) {
            return <EmptyAmountText variant={variant} />;
        }
        if (isLoading) {
            return <EmptyAmountSkeleton variant={variant} />;
        }
        if (value === null) {
            return (
                <MissingFiatAmount
                    symbol={symbol}
                    tokenAddress={tokenAddress}
                    variant={variant}
                    testID={otherProps.testID}
                />
            );
        }

        const formattedValue = (
            <formatters.BaseCurrencyAmountFormatter
                value={value}
                maximumFractionDigits={maximumFractionDigits}
            />
        );

        return (
            <DiscreetAmountText
                value={formattedValue}
                variant={variant}
                discreetMode={discreetMode}
                {...otherProps}
            />
        );
    },
);
