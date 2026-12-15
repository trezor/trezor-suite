import { useEffect } from 'react';

import { ContextMessage } from '@suite/message-system';
import { selectTradeServerEnvironment } from '@suite/settings';
import { Context } from '@suite-common/message-system';
import { buyFormActions, openBuyFormThunk } from '@suite-common/trading';
import { Column } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { BuyContinueButton } from './components/BuyContinueButton';
import { BuyDetails } from './components/BuyDetails';
import { BuyOfferMessage } from './components/BuyOfferMessage';
import { BuyOtcBanner } from './components/BuyOtcBanner';
import { BuyTorWarning } from './components/BuyTorWarning';
import { BuyYouGet } from './components/BuyYouGet';
import { BuyYouPay } from './components/BuyYouPay';
import { useBuyFormSelector } from './hooks/useBuyFormSelector';
import { FormCard } from '../../components/FormCard/FormCard';
import { ReceiveContextProvider } from '../../components/ReceiveContext/ReceiveContextProvider';
import { TradingEnvironmentWarning } from '../../components/TradingEnvironmentWarning/TradingEnvironmentWarning';

type TradingBuyFormProps = {
    onOpenDestinationTagGuide: () => void;
};

export const TradingBuyForm = ({ onOpenDestinationTagGuide }: TradingBuyFormProps) => {
    const tradeServerEnvironment = useBuyFormSelector(selectTradeServerEnvironment);
    const { dispatch } = useServices(injectDispatch);

    useEffect(() => {
        dispatch(openBuyFormThunk());

        return () => {
            dispatch(buyFormActions.closed());
        };
    }, [dispatch]);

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
                <TradingEnvironmentWarning tradingEnvironment={tradeServerEnvironment} />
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
