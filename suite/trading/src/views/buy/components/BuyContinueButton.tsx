import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import {
    type BuyFormSelectorState,
    selectBuyFormHasQuote,
    selectBuyFormIsFetchingQuotes,
    selectBuyFormIsQuoteReady,
    useTradingBuyCatalogQuery,
} from '@suite-common/trading';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Button } from '@trezor/components';

import { BuyActivateTokenButton } from './BuyActivateTokenButton';
import { useReceiveContext } from '../../../components/ReceiveContext/receiveContext';
import { useStartTradingFlow } from '../../../tradingFlow/useStartTradingFlow';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormTokenActivation } from '../hooks/useBuyFormTokenActivation';
import {
    type BuyFormReceiveSelectorState,
    selectBuyFormReceiveAddress,
} from '../state/buyFormReceiveSelectors';

export const BuyContinueButton = () => {
    const { data: buyCatalog } = useTradingBuyCatalogQuery();
    const hasQuote = useSelector(selectBuyFormHasQuote);
    const isQuoteReady = useSelector((state: BuyFormSelectorState) =>
        selectBuyFormIsQuoteReady(state, buyCatalog?.buyInfo),
    );
    const isFetchingQuotes = useSelector(selectBuyFormIsFetchingQuotes);
    const hasReceiveAddress = useSelector(
        (state: BuyFormReceiveSelectorState) => !!selectBuyFormReceiveAddress(state),
    );
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);
    const receiveContext = useReceiveContext();
    const startTradingFlow = useStartTradingFlow();
    const { submit } = useBuyFormActions();
    const tokenActivation = useBuyFormTokenActivation(hasQuote && hasReceiveAddress);

    if (!hasQuote) {
        return null;
    }

    if (tokenActivation) {
        return (
            <BuyActivateTokenButton
                account={tokenActivation.account}
                token={tokenActivation.token}
                onModalClose={tokenActivation.refetch}
            />
        );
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
