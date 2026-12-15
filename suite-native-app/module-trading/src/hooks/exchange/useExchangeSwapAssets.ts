import { useSelector } from 'react-redux';

import type { ExchangeTrade } from 'invity-api';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { useTradingAssets } from '@suite-common/trading';
import { type AccountsRootState } from '@suite-common/wallet-core';
import { type CombinedLabelingState } from '@suite-native/labeling';
import {
    type TradingHistoryDetailCryptoAsset,
    getTradingHistoryDetailCryptoAsset,
} from '@suite-native/trading-history';
import {
    selectAccountLabelWithNetworkFallback,
    selectExchangeSelectedReceiveAccount,
    selectExchangeSelectedSendAccount,
} from '@suite-native/trading-state';

import { useExchangeReceiveAmount } from './useExchangeReceiveAmount';

type ExchangeSwapAssets = {
    payAsset: TradingHistoryDetailCryptoAsset | undefined;
    getAsset: TradingHistoryDetailCryptoAsset | undefined;
};

export const useExchangeSwapAssets = (quote: ExchangeTrade | undefined): ExchangeSwapAssets => {
    const { createAssetOptionFromCryptoId } = useTradingAssets();
    const { receiveAmount } = useExchangeReceiveAmount(quote);
    const sendAccount = useSelector(selectExchangeSelectedSendAccount);
    const receiveAccount = useSelector(selectExchangeSelectedReceiveAccount);

    const payAccountLabel = useSelector((state: AccountsRootState & CombinedLabelingState) =>
        selectAccountLabelWithNetworkFallback(
            state,
            sendAccount?.key,
            quote?.send,
            selectSelectedDeviceKey(state),
        ),
    );
    const getAccountLabel = useSelector((state: AccountsRootState & CombinedLabelingState) =>
        selectAccountLabelWithNetworkFallback(
            state,
            receiveAccount?.account.key,
            quote?.receive,
            selectSelectedDeviceKey(state),
        ),
    );

    const payAsset =
        quote?.send && quote.sendStringAmount
            ? getTradingHistoryDetailCryptoAsset({
                  accountLabel: payAccountLabel,
                  amount: quote.sendStringAmount,
                  createAssetOptionFromCryptoId,
                  cryptoId: quote.send,
              })
            : undefined;
    const getAsset =
        quote?.receive && receiveAmount
            ? getTradingHistoryDetailCryptoAsset({
                  accountLabel: getAccountLabel,
                  amount: receiveAmount,
                  createAssetOptionFromCryptoId,
                  cryptoId: quote.receive,
              })
            : undefined;

    return { payAsset, getAsset };
};
