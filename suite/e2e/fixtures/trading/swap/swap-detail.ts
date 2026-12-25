import type { ExchangeTradeStatus } from 'invity-api';

import { getCryptoId } from '@suite-common/trading';
import { asNetworkSymbol } from '@trezor/network-module-types';

import type { SeededExchangeTrade } from '../../../support/tradingStore';
import {
    MOCK_TXID,
    TradeDetailState,
    getMockStatusUrl,
    getTradeDetailOrderId,
} from '../tradeDetail';

export const CEX_SWAP_SEND_AMOUNT = '0.0005';
export const CEX_SWAP_RECEIVE_AMOUNT = '0.35';

export const cexSwapDetailStates: readonly TradeDetailState<ExchangeTradeStatus>[] = [
    {
        status: 'CONFIRMING',
        headerTranslationKey: 'TR_TRADING_HEADER_PROCESSING_TITLE',
        translationKey: 'TR_TRADING_DETAIL_SENDING_TRANSACTION',
        hasStatusLink: true,
        hasTxid: false,
        hasPaymentInterruptionBanner: false,
    },
    {
        status: 'CONVERTING',
        headerTranslationKey: 'TR_TRADING_HEADER_PROCESSING_TITLE',
        translationKey: 'TR_TRADING_DETAIL_PROCESSING',
        translationValues: providerName => ({ providerName, type: 'swap' }),
        hasStatusLink: true,
        hasTxid: false,
        hasPaymentInterruptionBanner: false,
    },
    {
        status: 'SUCCESS',
        translationKey: 'TR_EXCHANGE_DETAIL_COMPLETE_TITLE',
        txid: MOCK_TXID,
        hasStatusLink: true,
        hasTxid: true,
        hasPaymentInterruptionBanner: false,
    },
    {
        status: 'ERROR',
        translationKey: 'TR_EXCHANGE_DETAIL_RETURNED_TITLE',
        isStatusUrlHidden: true,
        hasStatusLink: false,
        hasTxid: false,
        hasPaymentInterruptionBanner: false,
    },
    {
        status: 'KYC',
        translationKey: 'TR_EXCHANGE_DETAIL_KYC_REQUESTED_TITLE',
        hasStatusLink: true,
        hasTxid: false,
        hasPaymentInterruptionBanner: false,
    },
];

export const dexSwapDetailStates: readonly TradeDetailState<ExchangeTradeStatus>[] = [
    {
        status: 'CONVERTING',
        headerTranslationKey: 'TR_TRADING_HEADER_PROCESSING_TITLE',
        translationKey: 'TR_TRADING_DETAIL_SWAPPING_ON_PROVIDER',
        translationValues: providerName => ({ providerName }),
        txid: MOCK_TXID,
        hasStatusLink: true,
        hasTxid: true,
        hasPaymentInterruptionBanner: false,
    },
    {
        status: 'SUCCESS',
        translationKey: 'TR_EXCHANGE_DETAIL_COMPLETE_TITLE',
        txid: MOCK_TXID,
        hasStatusLink: true,
        hasTxid: true,
        hasPaymentInterruptionBanner: false,
    },
    {
        status: 'ERROR',
        translationKey: 'TR_EXCHANGE_DETAIL_RETURNED_TITLE',
        txid: MOCK_TXID,
        isStatusUrlHidden: true,
        hasStatusLink: false,
        hasTxid: true,
        hasPaymentInterruptionBanner: false,
    },
];

type BuildSwapDetailTradeParams = {
    state: TradeDetailState<ExchangeTradeStatus>;
    exchange: string;
    isDex: boolean;
};

export const getSwapDetailOrderId = (status: ExchangeTradeStatus, isDex: boolean) =>
    getTradeDetailOrderId(isDex ? 'dex-swap' : 'cex-swap', status);

export const buildSwapDetailTrade = ({
    state,
    exchange,
    isDex,
}: BuildSwapDetailTradeParams): SeededExchangeTrade => {
    const orderId = getSwapDetailOrderId(state.status, isDex);

    return {
        tradeType: 'exchange',
        date: '2025-12-15T12:00:00.000Z',
        sendSymbol: isDex ? 'eth' : 'btc',
        receiveSymbol: isDex ? 'btc' : 'ltc',
        data: {
            orderId,
            status: state.status,
            exchange,
            isDex,
            statusUrl: getMockStatusUrl(state, orderId),
            send: getCryptoId(asNetworkSymbol(isDex ? 'eth' : 'btc')),
            sendStringAmount: isDex ? '0.05' : CEX_SWAP_SEND_AMOUNT,
            receive: getCryptoId(asNetworkSymbol(isDex ? 'btc' : 'ltc')),
            receiveStringAmount: isDex ? '0.0015' : CEX_SWAP_RECEIVE_AMOUNT,
            receiveTxHash: state.txid,
        },
    };
};
