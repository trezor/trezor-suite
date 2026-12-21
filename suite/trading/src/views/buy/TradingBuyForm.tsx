import { ContextMessage } from '@suite/message-system';
import { Context } from '@suite-common/message-system';
import { useBuyFormLifecycle } from '@suite-common/trading';
import { Column } from '@trezor/components';

import { BuyContinueButton } from './components/BuyContinueButton';
import { BuyDetails } from './components/BuyDetails';
import { BuyOfferMessage } from './components/BuyOfferMessage';
import { BuyOtcBanner } from './components/BuyOtcBanner';
import { BuyTorWarning } from './components/BuyTorWarning';
import { BuyYouGet } from './components/BuyYouGet';
import { BuyYouPay } from './components/BuyYouPay';
import { selectBuyQuotesParams } from './state/buyFormReceiveSelectors';
import { FormCard } from '../../components/FormCard/FormCard';
import { ReceiveContextProvider } from '../../components/ReceiveContext/ReceiveContextProvider';

type TradingBuyFormProps = {
    onOpenDestinationTagGuide: () => void;
};

export const TradingBuyForm = ({ onOpenDestinationTagGuide }: TradingBuyFormProps) => {
    useBuyFormLifecycle(selectBuyQuotesParams);

    return (
        <ReceiveContextProvider onOpenDestinationTagGuide={onOpenDestinationTagGuide}>
            <Column
                gap={16}
                width="100%"
                maxWidth={400}
                alignSelf="center"
                alignItems="stretch"
                data-testid="@trading/buy/form"
            >
                <FormCard>
                    <BuyYouPay />
                    <BuyYouGet />
                </FormCard>
                <BuyDetails />
                <BuyOfferMessage />
                <BuyTorWarning />
                <BuyContinueButton />
                <BuyOtcBanner />
                <ContextMessage context={Context.getLegal('gateway')} />
            </Column>
        </ReceiveContextProvider>
    );
};
