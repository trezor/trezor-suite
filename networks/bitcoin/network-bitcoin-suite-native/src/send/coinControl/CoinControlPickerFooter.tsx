import { useMemo } from 'react';
import { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';

import {
    AnimatedView,
    Button,
    HStack,
    ScreenFooterGradient,
    Text,
    VStack,
} from '@suite-native/atoms';
import { ExactCryptoAmountFormatter } from '@suite-native/formatters';
import { Translation } from '@suite-native/intl';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

type CoinControlPickerFooterProps = {
    selectedTotal: string;
    onSubmit: () => void;
    symbol: NetworkSymbol;
    amount?: string;
};

const gradientStyle = prepareNativeStyle(utils => ({
    height: utils.spacings.sp16,
    top: -utils.spacings.sp16,
}));

const footerStyle = prepareNativeStyle(utils => ({
    backgroundColor: utils.colors.surfaceFillPage,
}));

export const CoinControlPickerFooter = ({
    selectedTotal,
    onSubmit,
    amount,
    symbol,
}: CoinControlPickerFooterProps) => {
    const { applyStyle } = useNativeStyles();
    const missingToAmount = useMemo(
        () =>
            amount && amount !== '0' && Number(selectedTotal) < Number(amount)
                ? Number(amount) - Number(selectedTotal)
                : null,
        [amount, selectedTotal],
    );

    return (
        <>
            <ScreenFooterGradient style={applyStyle(gradientStyle)} />
            <VStack
                style={applyStyle(footerStyle)}
                paddingHorizontal="sp16"
                paddingBottom="sp16"
                paddingTop="sp16"
                spacing="sp12"
            >
                <VStack spacing="sp4">
                    <HStack justifyContent="space-between">
                        <Text variant={missingToAmount ? 'body-sm' : 'body-md'}>
                            <Translation id="moduleSend.coinControl.utxos.selected" />
                        </Text>
                        <ExactCryptoAmountFormatter
                            isBalance={false}
                            variant={missingToAmount ? 'body-sm' : 'body-md'}
                            color={missingToAmount ? 'contentSecondary' : 'contentPrimary'}
                            value={selectedTotal}
                            symbol={symbol}
                            // In the send form, users must always see real values, even when privacy mode is enabled.
                            discreetMode="disabled"
                        />
                    </HStack>
                    {missingToAmount && (
                        <AnimatedView entering={FadeIn} exiting={FadeOut}>
                            <HStack justifyContent="space-between">
                                <Text variant="body-md">
                                    <Translation id="moduleSend.coinControl.utxos.remaining" />
                                </Text>
                                <ExactCryptoAmountFormatter
                                    variant="body-md"
                                    value={missingToAmount}
                                    symbol={symbol}
                                    isBalance={false}
                                    // In the send form, users must always see real values, even when privacy mode is enabled.
                                    discreetMode="disabled"
                                />
                            </HStack>
                        </AnimatedView>
                    )}
                </VStack>

                {!missingToAmount && (
                    <AnimatedView entering={SlideInDown.duration(300)} exiting={SlideOutDown}>
                        <Button onPress={onSubmit}>
                            <Translation id="generic.buttons.confirm" />
                        </Button>
                    </AnimatedView>
                )}
            </VStack>
        </>
    );
};
