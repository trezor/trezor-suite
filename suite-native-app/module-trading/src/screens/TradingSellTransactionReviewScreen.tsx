import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { type TradingStackRoutes } from '@suite-native/navigation';
import { useSellAnalyticReportCallback } from '@suite-native/trading-analytics';
import { type TradingStackScreenProps } from '@suite-native/trading-types';

import { TradingTransactionReview } from '../components/reviewOutputs/TradingTransactionReview';
import { useSellFlow } from '../hooks/sell/useSellFlow';

type TradingSellTransactionReviewScreenProps =
    TradingStackScreenProps<TradingStackRoutes.TradingSellTransactionReview>;

export const TradingSellTransactionReviewScreen = ({
    route,
}: TradingSellTransactionReviewScreenProps) => {
    const { accountKey, tokenContract, orderId } = route.params;
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    const {
        signAndSendTransaction,
        isTransactionSendConsentRequested,
        resolveTransactionSendConsent,
    } = useSellFlow();

    const analyticsReportCallback = useSellAnalyticReportCallback();

    return (
        <TradingTransactionReview
            accountKey={accountKey}
            deviceKey={selectedDeviceKey}
            tokenContract={tokenContract}
            orderId={orderId}
            tradingType="sell"
            signAndSendTransaction={signAndSendTransaction}
            isTransactionSendConsentRequested={isTransactionSendConsentRequested}
            resolveTransactionSendConsent={resolveTransactionSendConsent}
            reportToAnalytics={analyticsReportCallback}
        />
    );
};
