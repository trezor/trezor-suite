import { SellDetailProgress } from './SellDetailProgress';
import { SellDetailResult } from './SellDetailResult';
import { useSellDetailTrade } from '../hooks/useSellDetailTrade';
import { getSellDetailStatusStep } from '../utils/sellDetailUtils';

export const SellDetailStatus = () => {
    const { tradeStatus } = useSellDetailTrade();
    const statusStep = getSellDetailStatusStep(tradeStatus);

    if (statusStep === 'pending') {
        return <SellDetailProgress />;
    }

    return <SellDetailResult result={statusStep} />;
};
