import { Translation } from '@suite/intl';
import {
    selectBuyFormHasQuote,
    selectBuyFormIsFetchingQuotes,
    selectBuyFormIsQuoteReady,
    useTradingBuyCatalogQuery,
} from '@suite-common/trading';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Button } from '@trezor/components';

import { useReceiveContext } from '../../../components/ReceiveContext/receiveContext';
import { useStartTradingFlow } from '../../../tradingFlow/useStartTradingFlow';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormSelector } from '../hooks/useBuyFormSelector';
import { selectBuyFormReceiveAddress } from '../state/buyFormReceiveSelectors';

export const BuyContinueButton = () => {
    const { data: buyCatalog } = useTradingBuyCatalogQuery();
    const hasQuote = useBuyFormSelector(selectBuyFormHasQuote);
    const isQuoteReady = useBuyFormSelector(state =>
        selectBuyFormIsQuoteReady(state, buyCatalog?.buyInfo),
    );
    const isFetchingQuotes = useBuyFormSelector(selectBuyFormIsFetchingQuotes);
    const hasReceiveAddress = useBuyFormSelector(state => !!selectBuyFormReceiveAddress(state));
    const isDiscoveryRunning = useBuyFormSelector(selectHasRunningDiscovery);
    const receiveContext = useReceiveContext();
    const startTradingFlow = useStartTradingFlow();
    const { submit } = useBuyFormActions();

    if (!hasQuote) {
        return null;
    }

    const handleClick = () => {
        if (!hasReceiveAddress) {
            receiveContext.open('accountModal');

            return;
        }

        startTradingFlow();
        submit();
    };

    return (
        <Button
            onClick={handleClick}
            isDisabled={!isQuoteReady || isDiscoveryRunning}
            isLoading={isFetchingQuotes}
            intent="brand"
            size="large"
            width="100%"
            data-testid="@trading/form/buy-button"
        >
            <Translation id="TR_CONTINUE" />
        </Button>
    );
};
