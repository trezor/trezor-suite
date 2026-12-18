import { ContextMessage } from '@suite/message-system';
import { BuyFooter } from '@suite/trading';
import { Context } from '@suite-common/message-system';
import { TradingTokenMetadataProvider, type TradingType } from '@suite-common/trading';
import { TradingAvailabilityGuard, TradingBuyFormWrapper, TradingLayout } from '@trezor/suite';

export const TradingBuyFormPage = () => {
    const type: TradingType = 'buy';

    return (
        <TradingLayout>
            <ContextMessage context={Context.getTrading(type)} />
            <TradingAvailabilityGuard type={type}>
                <TradingTokenMetadataProvider>
                    <TradingBuyFormWrapper />
                    <BuyFooter />
                </TradingTokenMetadataProvider>
            </TradingAvailabilityGuard>
        </TradingLayout>
    );
};
