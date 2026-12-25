import type { SellTradeStatus } from 'invity-api';

import { getCryptoId } from '@suite-common/trading';
import { asNetworkSymbol } from '@trezor/network-module-types';

import type { SeededSellTrade } from '../../../support/tradingStore';
import {
    MOCK_TXID,
    TradeDetailMockData,
    TradeDetailState,
    getMockStatusUrl,
    getTradeDetailOrderId,
} from '../tradeDetail';

const preSendState = (status: SellTradeStatus): TradeDetailState<SellTradeStatus> => ({
    status,
    headerTranslationKey: 'TR_SELL_HEADER_TITLE',
    translationKey: 'TR_TRADING_DETAIL_SENDING_TRANSACTION',
    hasStatusLink: true,
    hasTxid: false,
    hasPaymentInterruptionBanner: false,
});

export const sellDetailStates: readonly TradeDetailState<SellTradeStatus>[] = [
    preSendState('REQUESTING'),
    preSendState('LOGIN_REQUEST'),
    preSendState('SITE_ACTION_REQUEST'),
    {
        status: 'PENDING',
        headerTranslationKey: 'TR_TRADING_HEADER_PROCESSING_TITLE',
        translationKey: 'TR_TRADING_DETAIL_PROCESSING',
        translationValues: providerName => ({ providerName, type: 'sell' }),
        txid: MOCK_TXID,
        hasStatusLink: true,
        hasTxid: true,
        hasPaymentInterruptionBanner: false,
    },
    {
        status: 'SUCCESS',
        translationKey: 'TR_SELL_DETAIL_COMPLETE_TITLE',
        txid: MOCK_TXID,
        hasStatusLink: true,
        hasTxid: true,
        hasPaymentInterruptionBanner: false,
    },
    {
        status: 'ERROR',
        translationKey: 'TR_SELL_DETAIL_FAILED_TITLE',
        txid: MOCK_TXID,
        hasStatusLink: true,
        hasTxid: true,
        hasPaymentInterruptionBanner: false,
    },
    {
        status: 'BLOCKED',
        translationKey: 'TR_SELL_DETAIL_FAILED_TITLE',
        isStatusUrlHidden: true,
        hasStatusLink: false,
        hasTxid: false,
        hasPaymentInterruptionBanner: false,
    },
    {
        status: 'CANCELLED',
        translationKey: 'TR_SELL_DETAIL_FAILED_TITLE',
        hasStatusLink: true,
        hasTxid: false,
        hasPaymentInterruptionBanner: false,
    },
    {
        status: 'REFUNDED',
        translationKey: 'TR_SELL_DETAIL_FAILED_TITLE',
        txid: MOCK_TXID,
        hasStatusLink: true,
        hasTxid: true,
        hasPaymentInterruptionBanner: false,
    },
];

export const sellResumableStatuses: readonly SellTradeStatus[] = ['SUBMITTED', 'SEND_CRYPTO'];

type BuildSellDetailTradeParams = {
    trade: TradeDetailMockData<SellTradeStatus>;
    exchange: string;
};

export const getSellDetailOrderId = (status: SellTradeStatus) =>
    getTradeDetailOrderId('sell', status);

export const buildSellDetailTrade = ({
    trade,
    exchange,
}: BuildSellDetailTradeParams): SeededSellTrade => {
    const orderId = getSellDetailOrderId(trade.status);

    return {
        tradeType: 'sell',
        date: '2025-12-15T12:00:00.000Z',
        sendSymbol: 'btc',
        data: {
            orderId,
            status: trade.status,
            exchange,
            statusUrl: getMockStatusUrl(trade, orderId),
            amountInCrypto: true,
            cryptoCurrency: getCryptoId(asNetworkSymbol('btc')),
            cryptoStringAmount: '0.001',
            fiatCurrency: 'EUR',
            fiatStringAmount: '80',
            txid: trade.txid,
        },
    };
};
