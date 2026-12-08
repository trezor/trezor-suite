import type { BuyTradeStatus } from 'invity-api';

import { getCryptoId } from '@suite-common/trading';
import { asNetworkSymbol } from '@trezor/network-module-types';

import type { SeededBuyTrade } from '../../../support/tradingStore';
import { TradeDetailState, getMockStatusUrl, getTradeDetailOrderId } from '../tradeDetail';

const waitingForUserState = (status: BuyTradeStatus): TradeDetailState<BuyTradeStatus> => ({
    status,
    headerTranslationKey: 'TR_BUY_HEADER_TITLE',
    translationKey: 'TR_BUY_DETAIL_WAITING_FOR_USER_TITLE',
    hasStatusLink: true,
    hasTxid: false,
    hasPaymentInterruptionBanner: false,
});

const submittedState = waitingForUserState('SUBMITTED');

const approvalPendingState: TradeDetailState<BuyTradeStatus> = {
    status: 'APPROVAL_PENDING',
    headerTranslationKey: 'TR_TRADING_HEADER_PROCESSING_TITLE',
    translationKey: 'TR_TRADING_DETAIL_PROCESSING',
    translationValues: providerName => ({ providerName, type: 'buy' }),
    hasStatusLink: true,
    hasTxid: false,
    hasPaymentInterruptionBanner: false,
};

const successState: TradeDetailState<BuyTradeStatus> = {
    status: 'SUCCESS',
    translationKey: 'TR_BUY_DETAIL_COMPLETE_TITLE',
    hasStatusLink: true,
    hasTxid: false,
    hasPaymentInterruptionBanner: false,
};

export const buyDetailStates: readonly TradeDetailState<BuyTradeStatus>[] = [
    waitingForUserState('LOGIN_REQUEST'),
    waitingForUserState('REQUESTING'),
    submittedState,
    {
        ...waitingForUserState('WAITING_FOR_USER'),
        isStatusUrlHidden: true,
        hasStatusLink: false,
        hasPaymentInterruptionBanner: true,
    },
    approvalPendingState,
    successState,
    {
        status: 'ERROR',
        translationKey: 'TR_BUY_DETAIL_FAILED_TITLE',
        hasStatusLink: true,
        hasTxid: false,
        hasPaymentInterruptionBanner: false,
    },
    {
        status: 'BLOCKED',
        translationKey: 'TR_BUY_DETAIL_FAILED_TITLE',
        isStatusUrlHidden: true,
        hasStatusLink: false,
        hasTxid: false,
        hasPaymentInterruptionBanner: false,
    },
];

export const buyStatusTransition = [submittedState, approvalPendingState, successState] as const;

type BuildBuyDetailTradeParams = {
    state: TradeDetailState<BuyTradeStatus>;
    exchange: string;
};

export const getBuyDetailOrderId = (status: BuyTradeStatus) => getTradeDetailOrderId('buy', status);

export const buildBuyDetailTrade = ({
    state,
    exchange,
}: BuildBuyDetailTradeParams): SeededBuyTrade => {
    const orderId = getBuyDetailOrderId(state.status);

    return {
        tradeType: 'buy',
        date: '2025-12-15T12:00:00.000Z',
        receiveSymbol: 'btc',
        data: {
            orderId,
            paymentId: `${orderId}-payment`,
            status: state.status,
            exchange,
            statusUrl: getMockStatusUrl(state, orderId),
            fiatCurrency: 'EUR',
            fiatStringAmount: '100',
            receiveCurrency: getCryptoId(asNetworkSymbol('btc')),
            receiveStringAmount: '0.001',
        },
    };
};
