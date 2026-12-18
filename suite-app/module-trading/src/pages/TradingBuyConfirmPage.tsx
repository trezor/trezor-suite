import { BuyConfirmScreen } from '@suite/trading';
import { useTradingPageHeader } from '@trezor/suite';

export const TradingBuyConfirmPage = () => {
    useTradingPageHeader();

    return <BuyConfirmScreen />;
};
