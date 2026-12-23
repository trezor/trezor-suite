import { FadeInLeft, FadeOutLeft } from 'react-native-reanimated';
import { useSelector } from 'react-redux';

import { getNetworkType } from '@suite-common/wallet-config';
import { type AccountsRootState, selectAccountNetworkSymbol } from '@suite-common/wallet-core';
import type { AccountKey } from '@suite-common/wallet-types';
import { AnimatedView, Box, Button, Card, HStack, VStack } from '@suite-native/atoms';
import { CryptoToFiatAmountFormatter, ExactCryptoAmountFormatter } from '@suite-native/formatters';
import { Translation } from '@suite-native/intl';
import { isFinalPrecomposedTransaction } from '@trezor/network-module-suite-common-types';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { CustomFeeLabel } from './CustomFeeLabel';
import { selectCustomFeeLevel } from '../../../selectors';
import { feeAmountStyle, feeRowStyle } from '../FeeRow.styles';

export type CustomFeeCardProps = {
    accountKey: AccountKey;
    onEdit: () => void;
    onCancel: () => void;
};

const cardStyle = prepareNativeStyle(utils => ({
    ...utils.boxShadows.none,
}));

export const CustomFeeCard = ({ accountKey, onEdit, onCancel }: CustomFeeCardProps) => {
    const { applyStyle } = useNativeStyles();

    const customFeeTransaction = useSelector(selectCustomFeeLevel);

    const symbol = useSelector((state: AccountsRootState) =>
        selectAccountNetworkSymbol(state, accountKey),
    );

    if (!isFinalPrecomposedTransaction(customFeeTransaction) || !symbol) {
        return null;
    }

    const networkType = getNetworkType(symbol);

    return (
        <AnimatedView entering={FadeInLeft.delay(300)} exiting={FadeOutLeft}>
            <Card style={applyStyle(cardStyle)}>
                <VStack spacing="sp16">
                    <VStack spacing={0}>
                        <Box style={applyStyle(feeRowStyle)}>
                            <CustomFeeLabel networkType={networkType} />
                            <Box style={applyStyle(feeAmountStyle)}>
                                <CryptoToFiatAmountFormatter
                                    value={customFeeTransaction.fee}
                                    symbol={symbol}
                                    variant="body-md"
                                    textAlign="right"
                                    // Show the custom fee in fiat so the user can assess its cost.
                                    discreetMode="disabled"
                                />
                            </Box>
                        </Box>
                        <Box alignItems="flex-end">
                            <ExactCryptoAmountFormatter
                                adjustsFontSizeToFit
                                numberOfLines={1}
                                value={customFeeTransaction.fee}
                                symbol={symbol}
                                isBalance={false}
                                variant="body-sm"
                                textAlign="right"
                                // Show the exact crypto fee so the user can review the custom fee selection.
                                discreetMode="disabled"
                            />
                        </Box>
                    </VStack>
                    <HStack flex={1} justifyContent="space-between">
                        <Box flex={1}>
                            <Button onPress={onCancel} intent="critical" priority="secondary">
                                <Translation id="generic.buttons.cancel" />
                            </Button>
                        </Box>
                        <Box flex={2}>
                            <Button onPress={onEdit} intent="neutral" priority="secondary">
                                <Translation id="generic.buttons.edit" />
                            </Button>
                        </Box>
                    </HStack>
                </VStack>
            </Card>
        </AnimatedView>
    );
};
