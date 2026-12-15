import { type BuyTrade } from 'invity-api';

import { getBuyQuoteShortfall, selectTradingBuyQuotesRequest } from '@suite-common/trading';

import { RequestedAmountShortfallNote } from '../../../components/RequestedAmountShortfallNote/RequestedAmountShortfallNote';
import { useBuyFormSelector } from '../hooks/useBuyFormSelector';

type BuyQuoteShortfallNoteProps = {
    quote: BuyTrade;
};

export const BuyQuoteShortfallNote = ({ quote }: BuyQuoteShortfallNoteProps) => {
    const quotesRequest = useBuyFormSelector(selectTradingBuyQuotesRequest);
    const shortfall = getBuyQuoteShortfall(quote, quotesRequest);

    return shortfall ? <RequestedAmountShortfallNote shortfall={shortfall} /> : null;
};
