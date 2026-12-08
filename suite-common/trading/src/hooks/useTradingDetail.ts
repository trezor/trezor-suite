import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useTradingBuyCatalogQuery } from '../queries/catalogs/useTradingBuyCatalogQuery';
import { useTradingExchangeCatalogQuery } from '../queries/catalogs/useTradingExchangeCatalogQuery';
import { useTradingSellCatalogQuery } from '../queries/catalogs/useTradingSellCatalogQuery';
import { type TradingRootState } from '../reducers/tradingCommonReducer';
import { selectTradingDetailData } from '../selectors/tradingSelectors';
import { tradingThunks } from '../thunks/common';
import { type TradingType } from '../types';
import type {
    TradingTradeInfoMapProps,
    TradingTradeTransactionMapProps,
    TradingUseDetailOutputWithoutAccountProps,
    TradingUseDetailPropsWithoutAccount,
} from '../types/tradingDetail';

export const useTradingDetailData = <T extends TradingType>(
    tradeType: TradingType,
): TradingUseDetailOutputWithoutAccountProps<T> => {
    const { transactionId, trade } = useSelector((state: TradingRootState) =>
        selectTradingDetailData(state, tradeType),
    ) as {
        transactionId: string | undefined;
        trade: TradingTradeTransactionMapProps[T] | undefined;
    };
    const { data: buyCatalog } = useTradingBuyCatalogQuery({ enabled: tradeType === 'buy' });
    const { data: sellCatalog } = useTradingSellCatalogQuery({ enabled: tradeType === 'sell' });
    const { data: exchangeCatalog } = useTradingExchangeCatalogQuery({
        enabled: tradeType === 'exchange',
    });
    const queryCatalogs = { buy: buyCatalog, sell: sellCatalog, exchange: exchangeCatalog };
    const info = queryCatalogs[tradeType] as TradingTradeInfoMapProps[T] | undefined;
    const { dispatch } = useServices(injectDispatch);

    useEffect(() => {
        dispatch(tradingThunks.loadInitialDataThunk({ activeSection: tradeType }));
    }, [dispatch, tradeType]);

    return {
        trade,
        transactionId,
        info,
    };
};

export const useTradingDetail = <T extends TradingType>({
    tradeType,
}: TradingUseDetailPropsWithoutAccount): TradingUseDetailOutputWithoutAccountProps<T> => {
    const { info, transactionId, trade } = useTradingDetailData(tradeType);

    return {
        info: info as TradingTradeInfoMapProps[T] | undefined,
        transactionId,
        trade: trade as TradingTradeTransactionMapProps[T] | undefined,
    };
};
