import { TradingTokenMetadataProvider } from '@suite-common/trading';

import { BuyDetailFeedback } from './components/BuyDetailFeedback';
import { BuyDetailFooter } from './components/BuyDetailFooter';
import { BuyDetailPaymentBanner } from './components/BuyDetailPaymentBanner';
import { BuyDetailSidebar } from './components/BuyDetailSidebar';
import { BuyDetailStatus } from './components/BuyDetailStatus';
import { BuyDetailSupportBanner } from './components/BuyDetailSupportBanner';
import { useBuyDetail } from './hooks/useBuyDetail';
import { DetailLayout } from '../../components/Detail/DetailLayout';

export const BuyDetailScreen = () => {
    const { hasTrade } = useBuyDetail();

    if (!hasTrade) {
        return null;
    }

    return (
        <TradingTokenMetadataProvider>
            <DetailLayout status={<BuyDetailStatus />} sidebar={<BuyDetailSidebar />}>
                <BuyDetailPaymentBanner />
                <BuyDetailFeedback />
                <BuyDetailSupportBanner />
            </DetailLayout>
            <BuyDetailFooter />
        </TradingTokenMetadataProvider>
    );
};
