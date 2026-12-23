import { useEffect } from 'react';

import { buyFormActions, openBuyFormThunk } from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { BuyContinueButton } from './components/BuyContinueButton';
import { BuyDetails } from './components/BuyDetails';
import { BuyOfferMessage } from './components/BuyOfferMessage';
import { BuyOtcBanner } from './components/BuyOtcBanner';
import { BuyTorWarning } from './components/BuyTorWarning';
import { BuyYouGet } from './components/BuyYouGet';
import { BuyYouPay } from './components/BuyYouPay';
import { FormCard } from '../../components/FormCard/FormCard';
import { FormLayout } from '../../components/FormLayout/FormLayout';
import { ReceiveContextProvider } from '../../components/ReceiveContext/ReceiveContextProvider';

type TradingBuyFormProps = {
    onOpenDestinationTagGuide: () => void;
};

export const TradingBuyForm = ({ onOpenDestinationTagGuide }: TradingBuyFormProps) => {
    const { dispatch } = useServices(injectDispatch);

    useEffect(() => {
        dispatch(openBuyFormThunk());

        return () => {
            dispatch(buyFormActions.closed());
        };
    }, [dispatch]);

    return (
        <ReceiveContextProvider onOpenDestinationTagGuide={onOpenDestinationTagGuide}>
            <FormLayout data-testid="@trading/buy/form">
                <FormCard>
                    <BuyYouPay />
                    <BuyYouGet />
                </FormCard>
                <BuyDetails />
                <BuyOfferMessage />
                <BuyTorWarning />
                <BuyContinueButton />
                <BuyOtcBanner />
            </FormLayout>
        </ReceiveContextProvider>
    );
};
