import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import {
    type TradingRootState,
    selectTradingPrefilledFromAccount,
    selectTradingSellAccountKey,
    tradingActions,
} from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSellDetailTrade } from './useSellDetailTrade';
import { useDetailStatusAnalytics } from '../../../hooks/useDetailStatusAnalytics';
import { useMissingTradeRedirect } from '../../../hooks/useMissingTradeRedirect';
import { useWatchTrade } from '../../../hooks/useWatchTrade';
import { getSellDetailStatusStep } from '../utils/sellDetailUtils';

export const useSellDetail = () => {
    const { dispatch } = useServices(injectDispatch);
    const { trade, tradeStatus, sendAccount } = useSellDetailTrade();
    const sellAccountKey = useSelector(selectTradingSellAccountKey);
    const prefilledAccountKey = useSelector(
        (state: TradingRootState) => selectTradingPrefilledFromAccount(state).key,
    );
    const prefilledCryptoId = useSelector(
        (state: TradingRootState) => selectTradingPrefilledFromAccount(state).cryptoId,
    );

    useMissingTradeRedirect('sell', trade);
    useWatchTrade({ account: sendAccount, trade });
    useDetailStatusAnalytics({
        tradeType: 'sell',
        tradeStatus,
        statusStep: trade ? getSellDetailStatusStep(tradeStatus) : undefined,
    });

    useEffect(() => {
        if (prefilledAccountKey && sellAccountKey) {
            dispatch(
                tradingActions.setTradingFromPrefilledAccount({
                    key: undefined,
                    cryptoId: prefilledCryptoId,
                }),
            );
        }
    }, [dispatch, prefilledAccountKey, prefilledCryptoId, sellAccountKey]);

    return { hasTrade: !!trade };
};
