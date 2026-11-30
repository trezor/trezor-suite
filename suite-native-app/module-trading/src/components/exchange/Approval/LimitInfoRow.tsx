import type { PropsWithChildren } from 'react';
import { useSelector } from 'react-redux';

import {
    cryptoIdToNetworkAndContractAddress,
    selectTradingExchangeSelectedQuote,
    useTradingUtils,
} from '@suite-common/trading';
import { HStack, Text, VStack } from '@suite-native/atoms';
import { Icon, TokenIcon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import { TradeInfoRow } from '@suite-native/trading-atoms';

import { UnlimitedAllowanceLabel } from './UnlimitedAllowanceLabel';
import { hasPreapprovedLimit } from '../../../utils/exchange/quotesUtils';
import { TradingCoinAmountFormatter } from '../../general/TradingCoinAmountFormatter';

type LimitInfoRowProps = PropsWithChildren<{
    isCompact?: boolean;
    onPress?: () => void;
    testID?: string;
    withCaret?: boolean;
}>;

export const LimitInfoRow = ({
    isCompact,
    onPress,
    testID,
    withCaret,
    children,
}: LimitInfoRowProps) => {
    const { cryptoIdToCoinSymbol, cryptoIdToCoinName } = useTradingUtils();
    const quote = useSelector(selectTradingExchangeSelectedQuote);

    if (!quote?.send) {
        return null;
    }

    const { send, sendStringAmount, approvalType } = quote;
    const { network, contractAddress } = cryptoIdToNetworkAndContractAddress(send);

    return (
        <TradeInfoRow isCompact={isCompact} onPress={onPress} testID={testID}>
            <VStack flex={1}>
                <HStack justifyContent="space-between" alignItems="center">
                    <Text variant="body-sm" color="contentSecondary">
                        {hasPreapprovedLimit(quote) ? (
                            <Translation id="moduleTrading.tradingExchangeApprovalScreen.newLimitLabel" />
                        ) : (
                            <Translation id="moduleTrading.tradingExchangeApprovalScreen.limitLabel" />
                        )}
                    </Text>
                    <HStack alignItems="center">
                        {!!network?.symbol && (
                            <TokenIcon
                                networkSymbol={network.symbol}
                                contractAddress={contractAddress}
                                tokenSymbol={cryptoIdToCoinSymbol(send) || cryptoIdToCoinName(send)}
                                size="extraSmall"
                            />
                        )}
                        {approvalType === 'INFINITE' ? (
                            <UnlimitedAllowanceLabel />
                        ) : (
                            <TradingCoinAmountFormatter
                                amount={sendStringAmount}
                                cryptoId={send}
                                variant="body-sm-strong"
                                color="contentPrimary"
                            />
                        )}
                        {withCaret && <Icon name="caretDown" size="medium" />}
                    </HStack>
                </HStack>
                {children}
            </VStack>
        </TradeInfoRow>
    );
};
