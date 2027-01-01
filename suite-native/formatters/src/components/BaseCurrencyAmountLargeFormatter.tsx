import { type BaseCurrencyAmount as BaseCurrencyAmountValue } from '@suite-common/wallet-types';
import { Box, Discreet, HStack, Text } from '@suite-native/atoms';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { type FormatterProps } from '../types';
import { AmountText } from './AmountText';
import { BaseCurrencyAmount, type FormattedBaseCurrencyAmount } from './BaseCurrencyAmount';
import { MissingFiatAmount } from './MissingFiatAmount';

type BalanceFormatterProps = FormatterProps<BaseCurrencyAmountValue | null> & {
    testID?: string;
    isDiscreet?: boolean;
    symbol?: NetworkSymbol;
};

const wholeNumberStyle = prepareNativeStyle(utils => ({
    flexShrink: 1,
    marginBottom: -utils.spacings.sp8,
    textAlign: 'center',
}));

type BaseCurrencyAmountLargeContentProps = FormattedBaseCurrencyAmount & {
    testID?: string;
};

const BaseCurrencyAmountLargeContent = ({
    currencySymbol,
    wholeNumber,
    decimalNumber,
    isCryptoCurrency,
    testID,
}: BaseCurrencyAmountLargeContentProps) => {
    const { applyStyle } = useNativeStyles();

    const valueElement = (
        <Box flexDirection="row" alignItems="flex-end" flexShrink={1}>
            <AmountText
                value={wholeNumber}
                variant="headline-lg"
                style={applyStyle(wholeNumberStyle)}
            />
            <AmountText
                value={decimalNumber}
                variant={isCryptoCurrency ? 'headline-lg' : 'headline-sm'}
                style={isCryptoCurrency ? applyStyle(wholeNumberStyle) : undefined}
            />
        </Box>
    );

    const currencyElement = <Text variant="headline-sm">{currencySymbol}</Text>;

    return (
        <Box flexDirection="row" alignItems="flex-end" flexShrink={1} testID={testID}>
            {isCryptoCurrency ? (
                <HStack spacing="sp8" alignItems="flex-end">
                    {valueElement}
                    {currencyElement}
                </HStack>
            ) : (
                <>
                    {currencyElement}
                    {valueElement}
                </>
            )}
        </Box>
    );
};

export const BaseCurrencyAmountLargeFormatter = ({
    value,
    testID,
    isDiscreet = false,
    symbol,
}: BalanceFormatterProps) => {
    if (value === null) {
        return <MissingFiatAmount symbol={symbol} variant="headline-lg" testID={testID} />;
    }

    const amount = (
        <BaseCurrencyAmount value={value}>
            {formattedAmount => (
                <BaseCurrencyAmountLargeContent {...formattedAmount} testID={testID} />
            )}
        </BaseCurrencyAmount>
    );

    return isDiscreet ? <Discreet textVariant="headline-lg">{amount}</Discreet> : amount;
};
