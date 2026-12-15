import { useSelector } from 'react-redux';

import { type BuyTrade } from 'invity-api';

import { getBuyQuoteShortfall, selectTradingBuyQuotesRequest } from '@suite-common/trading';

import { RequestedAmountShortfallNote } from '../../../components/RequestedAmountShortfallNote/RequestedAmountShortfallNote';

type BuyQuoteShortfallNoteProps = {
    quote: BuyTrade;
};

export const BuyQuoteShortfallNote = ({ quote }: BuyQuoteShortfallNoteProps) => {
    const quotesRequest = useSelector(selectTradingBuyQuotesRequest);
    const shortfall = getBuyQuoteShortfall(quote, quotesRequest);

    return shortfall ? <RequestedAmountShortfallNote shortfall={shortfall} /> : null;
};
