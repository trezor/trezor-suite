import { useEffect } from 'react';

import { Translation } from '@suite/intl';
import { Banner, Button, Column } from '@trezor/components';

import { BuyContinueButton } from './components/BuyContinueButton';
import { BuyDetails } from './components/BuyDetails';
import { BuyYouGet } from './components/BuyYouGet';
import { BuyYouPay } from './components/BuyYouPay';
import { useBuyFormActions } from './hooks/useBuyFormActions';
import { useBuyFormValue } from './hooks/useBuyFormValue';
import { selectBuyFormIsSubmittable } from './state/buyFormSelectors';
import { FormCard } from '../../components/FormCard/FormCard';
import { ReceiveContextProvider } from '../../components/ReceiveContext/ReceiveContextProvider';

type TradingBuyFormProps = {
    onOpenDestinationTagGuide: () => void;
};

export const TradingBuyForm = ({ onOpenDestinationTagGuide }: TradingBuyFormProps) => {
    const isSubmittable = useBuyFormValue(selectBuyFormIsSubmittable);
    const { open, close, submit } = useBuyFormActions();

    useEffect(() => {
        open();

        return () => {
            close();
        };
    }, [open, close]);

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
                <BuyContinueButton />
                {isSubmittable && (
                    <Button
                        onClick={submit}
                        intent="brand"
                        size="large"
                        width="100%"
                        data-testid="@trading/buy/form/submit"
                    >
                        <Translation id="TR_BUY" />
                    </Button>
                )}
            </Column>
        </ReceiveContextProvider>
    );
};
