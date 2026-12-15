import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { type TradingStackRoutes } from '@suite-native/navigation';
import { useExchangeAnalyticReportCallback } from '@suite-native/trading-analytics';
import { type TradingStackScreenProps } from '@suite-native/trading-types';

import { TradingTransactionReview } from '../components/reviewOutputs/TradingTransactionReview';
import { useExchangeFlow } from '../hooks/exchange/useExchangeFlow';

type TradingExchangeTransactionReviewScreenProps =
    TradingStackScreenProps<TradingStackRoutes.TradingExchangeTransactionReview>;

export const TradingExchangeTransactionReviewScreen = ({
    route,
}: TradingExchangeTransactionReviewScreenProps) => {
    const { accountKey, tokenContract, orderId, flowType } = route.params;
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    const {
        signAndSendTransaction,
        signDataAndConfirm,
        isTransactionSendConsentRequested,
        resolveTransactionSendConsent,
        isDexExchange,
    } = useExchangeFlow({ flowType, deviceKey: selectedDeviceKey });

    const analyticsReportCallback = useExchangeAnalyticReportCallback();

    const actionFn = flowType === 'sign-data' ? signDataAndConfirm : signAndSendTransaction;

    return (
        <TradingTransactionReview
            accountKey={accountKey}
            deviceKey={selectedDeviceKey}
            tokenContract={tokenContract}
            orderId={orderId}
            tradingType="exchange"
            signAndSendTransaction={actionFn}
            isTransactionSendConsentRequested={isTransactionSendConsentRequested}
            resolveTransactionSendConsent={resolveTransactionSendConsent}
            reportToAnalytics={analyticsReportCallback}
            exchangeFlowType={flowType}
            isDexExchange={isDexExchange}
        />
    );
};
