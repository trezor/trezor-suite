import { TradingTokenMetadataProvider } from '@suite-common/trading';

import { SellDetailFeedback } from './components/SellDetailFeedback';
import { SellDetailFooter } from './components/SellDetailFooter';
import { SellDetailSidebar } from './components/SellDetailSidebar';
import { SellDetailStatus } from './components/SellDetailStatus';
import { SellDetailSupportBanner } from './components/SellDetailSupportBanner';
import { useSellDetail } from './hooks/useSellDetail';
import { DetailLayout } from '../../components/Detail/DetailLayout';

export const SellDetailScreen = () => {
    const { hasTrade } = useSellDetail();

    if (!hasTrade) {
        return null;
    }

    return (
        <TradingTokenMetadataProvider>
            <DetailLayout status={<SellDetailStatus />} sidebar={<SellDetailSidebar />}>
                <SellDetailFeedback />
                <SellDetailSupportBanner />
            </DetailLayout>
            <SellDetailFooter />
        </TradingTokenMetadataProvider>
    );
};
