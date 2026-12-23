import { type ReactNode } from 'react';
import { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { AnimatedView, BannerInline, Box, Text, VStack } from '@suite-native/atoms';
import { CryptoToFiatAmountFormatter, ExactCryptoAmountFormatter } from '@suite-native/formatters';
import { Translation } from '@suite-native/intl';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { useNativeStyles } from '@trezor/styles-native';

import { CustomFeeInputs } from './CustomFeeInputs';
import { feeAmountStyle, feeRowStyle } from '../FeeRow.styles';

type CustomFeeContentProps = {
    symbol: NetworkSymbol;
    feeValue: string | null;
    isFeeLoading: boolean;
    errorMessage: ReactNode;
};

export const CustomFeeContent = ({
    symbol,
    feeValue,
    isFeeLoading,
    errorMessage,
}: CustomFeeContentProps) => {
    const { applyStyle } = useNativeStyles();

    return (
        <VStack marginTop="sp24" spacing="sp24" justifyContent="space-between" flex={1}>
            <CustomFeeInputs symbol={symbol} />
            <Box style={applyStyle(feeRowStyle)}>
                <Text variant="body-md-strong">
                    <Translation id="transactionManagement.fees.custom.bottomSheet.total" />
                </Text>
                <VStack style={applyStyle(feeAmountStyle)}>
                    {feeValue === null && !isFeeLoading ? (
                        <Text color="contentSecondary" textAlign="right">
                            <Translation id="transactionManagement.fees.levelUnavailable" />
                        </Text>
                    ) : (
                        <>
                            <CryptoToFiatAmountFormatter
                                textAlign="right"
                                value={feeValue}
                                isLoading={isFeeLoading}
                                symbol={symbol}
                                discreetMode="disabled"
                            />
                            <ExactCryptoAmountFormatter
                                textAlign="right"
                                adjustsFontSizeToFit
                                numberOfLines={1}
                                value={feeValue}
                                symbol={symbol}
                                variant="body-md"
                                isLoading={isFeeLoading}
                                isBalance={false}
                                discreetMode="disabled"
                            />
                        </>
                    )}
                </VStack>
            </Box>
            {errorMessage && (
                <AnimatedView entering={FadeInDown} exiting={FadeOutDown}>
                    <BannerInline intent="critical" title={errorMessage} />
                </AnimatedView>
            )}
        </VStack>
    );
};
