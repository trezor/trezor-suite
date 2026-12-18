import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { selectTradingExchangeSelectedQuote, useTradingCoinSymbol } from '@suite-common/trading';
import { useAlert } from '@suite-native/alerts';
import { Translation } from '@suite-native/intl';

export const useExchangeApprovalRequiredAlert = () => {
    const { showAlert } = useAlert();
    const selectedQuote = useSelector(selectTradingExchangeSelectedQuote);
    const coinSymbol = useTradingCoinSymbol(selectedQuote?.send);

    return useCallback(() => {
        showAlert({
            pictogramVariant: 'info',
            description: (
                <Translation
                    id="moduleTrading.tradingExchangeFlowScreen.swapStep.approvalRequiredAlert.description"
                    values={{ symbol: coinSymbol }}
                />
            ),
            primaryButtonTitle: <Translation id="generic.buttons.gotIt" />,
            isClosableByOutsidePress: true,
        });
    }, [coinSymbol, showAlert]);
};
