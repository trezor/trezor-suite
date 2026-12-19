import { BuyDetailScreen } from '@suite/trading';
import { useTradingPageHeader } from '@trezor/suite';

export const TradingBuyDetailPage = () => {
    useTradingPageHeader();

    return <BuyDetailScreen />;
};
