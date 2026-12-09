import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import {
    type TradingRootState,
    selectTradingCoinSymbolByCryptoId,
    selectTradingExchangeSelectedQuote,
} from '@suite-common/trading';
import { useAlert } from '@suite-native/alerts';
import { Translation } from '@suite-native/intl';

export const useExchangeApprovalRequiredAlert = () => {
    const { showAlert } = useAlert();
    const selectedQuote = useSelector(selectTradingExchangeSelectedQuote);
    const coinSymbol = useSelector((state: TradingRootState) =>
        selectTradingCoinSymbolByCryptoId(state, selectedQuote?.send),
    );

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
