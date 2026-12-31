import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import {
    selectSellFormIsAccountDataLoading,
    useSellFormAmountError,
    useSellFormCompose,
    useSellFormQuote,
} from '@suite-common/trading';
import { Button } from '@trezor/components';

import { useStartTradingFlow } from '../../../tradingFlow/useStartTradingFlow';
import { useSellFormActions } from '../hooks/useSellFormActions';

export const SellContinueButton = () => {
    const { quote, isLoading } = useSellFormQuote();
    const { composed, formState, hasFailed, isComposing } = useSellFormCompose();
    const { amountError } = useSellFormAmountError('base-currency');
    const isAccountDataLoading = useSelector(selectSellFormIsAccountDataLoading);
    const startTradingFlow = useStartTradingFlow();
    const { submit } = useSellFormActions();

    const isWaitingForNetworkFee = isComposing || (isLoading && !hasFailed);
    const isNetworkFeeMissing = !composed && !isWaitingForNetworkFee;

    if (!quote || amountError || isNetworkFeeMissing) {
        return null;
    }

    const handleClick = () => {
        if (!composed || !formState) {
            return;
        }

        startTradingFlow();
        submit({ quote, composed, formState });
    };

    return (
        <Button
            onClick={handleClick}
            isDisabled={isAccountDataLoading}
            isLoading={isLoading || isComposing}
            intent="brand"
            size="large"
            width="100%"
            data-testid="@trading/form/sell-button"
        >
            <Translation id="TR_CONTINUE" />
        </Button>
    );
};
