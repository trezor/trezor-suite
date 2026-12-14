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
import { Button, Column } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { BuyContinueButton } from './components/BuyContinueButton';
import { BuyDetails } from './components/BuyDetails';
import { BuyYouGet } from './components/BuyYouGet';
import { BuyYouPay } from './components/BuyYouPay';
import { useBuyFormActions } from './hooks/useBuyFormActions';
import { useBuyFormAsset } from './hooks/useBuyFormAsset';
import { useBuyFormSelector } from './hooks/useBuyFormSelector';
import {
    selectBuyFormIsSubmittable,
    selectBuyFormReceiveAddress,
} from './state/buyFormReceiveSelectors';
import { FormCard } from '../../components/FormCard/FormCard';
import { ReceiveContextProvider } from '../../components/ReceiveContext/ReceiveContextProvider';
import { TradingEnvironmentWarning } from '../../components/TradingEnvironmentWarning/TradingEnvironmentWarning';

type TradingBuyFormProps = {
    onOpenDestinationTagGuide: () => void;
};

export const TradingBuyForm = ({ onOpenDestinationTagGuide }: TradingBuyFormProps) => {
    const hasQuote = useBuyFormSelector(selectBuyFormHasQuote);
    const receiveAddress = useBuyFormSelector(selectBuyFormReceiveAddress);
    const isFetchingQuotes = useBuyFormSelector(selectBuyFormIsFetchingQuotes);
    const asset = useBuyFormAsset();
    const { data: buyCatalog } = useTradingBuyCatalogQuery();
    const isSubmittable = useBuyFormSelector(state =>
        selectBuyFormIsSubmittable(state, asset, buyCatalog?.buyInfo),
    );
    const tradeServerEnvironment = useBuyFormSelector(selectTradeServerEnvironment);
    const { submit } = useBuyFormActions();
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
                <BuyContinueButton />
                {hasQuote && receiveAddress && (
                    <Button
                        onClick={submit}
                        isDisabled={!isSubmittable}
                        isLoading={isFetchingQuotes}
                        intent="brand"
                        size="large"
                        width="100%"
                        data-testid="@trading/form/buy-button"
                    >
                        <Translation id="TR_BUY" />
                    </Button>
                )}
                <ContextMessage context={Context.getLegal('gateway')} />
            </Column>
        </ReceiveContextProvider>
    );
};
