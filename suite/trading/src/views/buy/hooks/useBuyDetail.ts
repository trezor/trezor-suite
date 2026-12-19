import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import {
    type TradingRootState,
    selectTradingBuyAccountKey,
    selectTradingPrefilledFromAccount,
    tradingActions,
} from '@suite-common/trading';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useBuyDetailTrade } from './useBuyDetailTrade';
import { useDetailStatusAnalytics } from '../../../hooks/useDetailStatusAnalytics';
import { useMissingTradeRedirect } from '../../../hooks/useMissingTradeRedirect';
import { useWatchTrade } from '../../../hooks/useWatchTrade';
import { getBuyDetailStatusStep } from '../utils/buyDetailUtils';

export const useBuyDetail = () => {
    const { dispatch } = useServices(injectDispatch);
    const { trade } = useBuyDetailTrade();
    const account = useSelector(
        (state: AccountsRootState) =>
            selectAccountByKey(state, trade?.selectedAccountKey) ?? undefined,
    );
    const buyAccountKey = useSelector(selectTradingBuyAccountKey);
    const prefilledAccountKey = useSelector(
        (state: TradingRootState) => selectTradingPrefilledFromAccount(state).key,
    );
    const prefilledCryptoId = useSelector(
        (state: TradingRootState) => selectTradingPrefilledFromAccount(state).cryptoId,
    );
    const tradeStatus = trade?.data.status;

    useMissingTradeRedirect('buy', trade);
    useWatchTrade({ account, trade });
    useDetailStatusAnalytics({
        tradeType: 'buy',
        tradeStatus,
        statusStep: getBuyDetailStatusStep(tradeStatus),
    });

    useEffect(() => {
        if (prefilledAccountKey && buyAccountKey) {
            dispatch(
                tradingActions.setTradingFromPrefilledAccount({
                    key: undefined,
                    cryptoId: prefilledCryptoId,
                }),
            );
        }
    }, [buyAccountKey, dispatch, prefilledAccountKey, prefilledCryptoId]);

    return { hasTrade: !!trade };
};
