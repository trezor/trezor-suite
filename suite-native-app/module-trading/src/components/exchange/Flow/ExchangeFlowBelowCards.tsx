import { useSelector } from 'react-redux';

import { selectTradingExchangeSelectedQuote } from '@suite-common/trading';
import { Footer } from '@suite-native/trading-provider-utils';

import { ExchangeFlowKycPolicyBanner } from './ExchangeFlowKycPolicyBanner';
import { type ExchangeFlowFooterState } from '../../../hooks/exchange/useExchangeFlowFooter';
import { ConfirmationQuoteDebugView } from '../Confirmation/ConfirmationQuoteDebugView';

export type ExchangeFlowBelowCardsProps = {
    state: ExchangeFlowFooterState | undefined;
};

export const ExchangeFlowBelowCards = ({ state }: ExchangeFlowBelowCardsProps) => {
    const quote = useSelector(selectTradingExchangeSelectedQuote);

    if (state?.type === 'preview') {
        return (
            <>
                <ExchangeFlowKycPolicyBanner exchange={quote?.exchange} />
                <Footer />
            </>
        );
    }

    if (state?.type === 'confirming') {
        return (
            <ConfirmationQuoteDebugView
                forceStatus={state.forceStatus}
                approvalTxid={state.approvalTxid}
                transactionStatus={state.transactionStatus}
            />
        );
    }

    return null;
};
