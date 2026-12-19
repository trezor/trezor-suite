import { Translation } from '@suite/intl';

import { DetailPaymentBanner } from '../../../components/Detail/DetailPaymentBanner';
import { useBuyDetailTrade } from '../hooks/useBuyDetailTrade';
import { getBuyDetailStatusStep } from '../utils/buyDetailUtils';

export const BuyDetailPaymentBanner = () => {
    const { trade, statusUrl } = useBuyDetailTrade();
    const isWaitingForPayment = getBuyDetailStatusStep(trade?.data.status) === 'waiting';

    if (!isWaitingForPayment || !!statusUrl) {
        return null;
    }

    return (
        <DetailPaymentBanner
            title={<Translation id="TR_BUY_DETAIL_PAYMENT_INTERRUPTION_TITLE" />}
            description={<Translation id="TR_BUY_DETAIL_PAYMENT_INTERRUPTION_TEXT" />}
        />
    );
};
