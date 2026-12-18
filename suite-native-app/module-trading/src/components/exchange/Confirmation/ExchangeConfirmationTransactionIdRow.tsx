import { Box, HStack, Text } from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import { TradeInfoRow } from '@suite-native/trading-atoms';

export type ExchangeConfirmationTransactionIdRowProps = {
    txid: string | null;
    onPress: () => void;
};

export const EXCHANGE_CONFIRMATION_TRANSACTION_ID_ROW_TEST_ID =
    '@trading/exchange-confirmation/transaction-id';

export const ExchangeConfirmationTransactionIdRow = ({
    txid,
    onPress,
}: ExchangeConfirmationTransactionIdRowProps) => {
    if (!txid) {
        return null;
    }

    return (
        <TradeInfoRow
            onPress={onPress}
            spacing="sp64"
            testID={EXCHANGE_CONFIRMATION_TRANSACTION_ID_ROW_TEST_ID}
        >
            <Text variant="body-sm" color="contentSecondary">
                <Translation id="moduleTrading.tradingConfirmationScreen.transactionId" />
            </Text>
            <HStack spacing={0} alignItems="center" flexShrink={1}>
                <Box flexShrink={1}>
                    <Text
                        variant="body-sm"
                        color="contentPrimary"
                        numberOfLines={1}
                        ellipsizeMode="middle"
                    >
                        {txid}
                    </Text>
                </Box>
                <Icon name="caretRight" size="mediumLarge" color="contentPrimary" />
            </HStack>
        </TradeInfoRow>
    );
};
