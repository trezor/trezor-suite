import { BuyDetailProgress } from './BuyDetailProgress';
import { BuyDetailResult } from './BuyDetailResult';
import { useBuyDetailTrade } from '../hooks/useBuyDetailTrade';
import { getBuyDetailStatusStep } from '../utils/buyDetailUtils';

export const BuyDetailStatus = () => {
    const { trade } = useBuyDetailTrade();
    const statusStep = getBuyDetailStatusStep(trade?.data.status);

    if (statusStep === 'success' || statusStep === 'error') {
        return <BuyDetailResult result={statusStep} />;
    }

    return <BuyDetailProgress />;
};
