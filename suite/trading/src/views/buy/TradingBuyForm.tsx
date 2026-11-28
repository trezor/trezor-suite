import { useEffect } from 'react';

import { Translation } from '@suite/intl';
import { ContextMessage } from '@suite/message-system';
import { selectTradeServerEnvironment } from '@suite/settings';
import { Context } from '@suite-common/message-system';
import { Banner, Button, Column } from '@trezor/components';

import { BuyDetails } from './components/BuyDetails';
import { BuyYouGet } from './components/BuyYouGet';
import { BuyYouPay } from './components/BuyYouPay';
import { useBuyFormActions } from './hooks/useBuyFormActions';
import { useBuyFormSelector } from './hooks/useBuyFormSelector';
import {
    selectBuyFormHasQuote,
    selectBuyFormIsFetchingQuotes,
    selectBuyFormIsSubmittable,
} from './state/buyFormSelectors';
import { FormCard } from '../../components/FormCard/FormCard';
import { TradingEnvironmentWarning } from '../../components/TradingEnvironmentWarning/TradingEnvironmentWarning';

export const TradingBuyForm = () => {
    const hasQuote = useBuyFormSelector(selectBuyFormHasQuote);
    const isFetchingQuotes = useBuyFormSelector(selectBuyFormIsFetchingQuotes);
    const isSubmittable = useBuyFormSelector(selectBuyFormIsSubmittable);
    const tradeServerEnvironment = useBuyFormSelector(selectTradeServerEnvironment);
    const { open, close, submit } = useBuyFormActions();

    useEffect(() => {
        open();

        return () => {
            close();
        };
    }, [open, close]);

    return (
        <Column
            gap={16}
            width="100%"
            maxWidth={400}
            alignSelf="center"
            alignItems="stretch"
            data-testid="@trading/buy/form"
        >
            <TradingEnvironmentWarning tradingEnvironment={tradeServerEnvironment} />
            {/* TEMPORARY(POC): remove once the rebuilt form replaces the current one. */}
            <Banner
                intent="warning"
                icon
                description="Showing the buy form POC. Turn debug mode off for the current form."
            />
            <FormCard>
                <BuyYouPay />
                <BuyYouGet />
            </FormCard>
            <BuyDetails />
            {hasQuote && (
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
    );
};
