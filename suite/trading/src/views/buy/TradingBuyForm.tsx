import { useEffect } from 'react';

import { Translation } from '@suite/intl';
import { ContextMessage } from '@suite/message-system';
import { selectTradeServerEnvironment } from '@suite/settings';
import { Context } from '@suite-common/message-system';
import {
    buyFormActions,
    openBuyFormThunk,
    selectBuyFormHasQuote,
    selectBuyFormIsFetchingQuotes,
    useTradingBuyCatalogQuery,
} from '@suite-common/trading';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Button, Column } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { BuyContinueButton } from './components/BuyContinueButton';
import { BuyDetails } from './components/BuyDetails';
import { BuyOfferMessage } from './components/BuyOfferMessage';
import { BuyOtcBanner } from './components/BuyOtcBanner';
import { BuyTorWarning } from './components/BuyTorWarning';
import { BuyYouGet } from './components/BuyYouGet';
import { BuyYouPay } from './components/BuyYouPay';
import { useBuyFormActions } from './hooks/useBuyFormActions';
import { useBuyFormSelector } from './hooks/useBuyFormSelector';
import {
    selectBuyFormIsSubmittable,
    selectBuyFormReceiveAddress,
} from './state/buyFormReceiveSelectors';
import { FormCard } from '../../components/FormCard/FormCard';
import { ReceiveContextProvider } from '../../components/ReceiveContext/ReceiveContextProvider';
import { TradingEnvironmentWarning } from '../../components/TradingEnvironmentWarning/TradingEnvironmentWarning';
import { useStartTradingFlow } from '../../tradingFlow/useStartTradingFlow';

type TradingBuyFormProps = {
    onOpenDestinationTagGuide: () => void;
};

export const TradingBuyForm = ({ onOpenDestinationTagGuide }: TradingBuyFormProps) => {
    const hasQuote = useBuyFormSelector(selectBuyFormHasQuote);
    const receiveAddress = useBuyFormSelector(selectBuyFormReceiveAddress);
    const isFetchingQuotes = useBuyFormSelector(selectBuyFormIsFetchingQuotes);
    const { data: buyCatalog } = useTradingBuyCatalogQuery();
    const isSubmittable = useBuyFormSelector(state =>
        selectBuyFormIsSubmittable(state, buyCatalog?.buyInfo),
    );
    const isDiscoveryRunning = useBuyFormSelector(selectHasRunningDiscovery);
    const tradeServerEnvironment = useBuyFormSelector(selectTradeServerEnvironment);
    const { submit } = useBuyFormActions();
    const startTradingFlow = useStartTradingFlow();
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
                {hasQuote && receiveAddress && (
                    <Button
                        onClick={() => {
                            startTradingFlow();
                            submit();
                        }}
                        isDisabled={!isSubmittable || isDiscoveryRunning}
                        isLoading={isFetchingQuotes}
                        intent="brand"
                        size="large"
                        width="100%"
                        data-testid="@trading/form/buy-button"
                    >
                        <Translation id="TR_CONTINUE" />
                    </Button>
                )}
                <BuyOtcBanner />
                <ContextMessage context={Context.getLegal('gateway')} />
            </Column>
        </ReceiveContextProvider>
    );
};
