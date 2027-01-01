import { SellDetailScreen } from '@suite/trading';
import { useTradingPageHeader } from '@trezor/suite';

export const TradingSellDetailPage = () => {
    useTradingPageHeader();

    return <SellDetailScreen />;
};
