import { type BuyQuote } from '@suite-common/trading';

import { RequestedAmountShortfallNote } from '../../../components/RequestedAmountShortfallNote/RequestedAmountShortfallNote';

type BuyQuoteShortfallNoteProps = {
    quote: BuyQuote;
};

export const BuyQuoteShortfallNote = ({ quote }: BuyQuoteShortfallNoteProps) =>
    quote.shortfall ? (
        <RequestedAmountShortfallNote
            shortfall={quote.shortfall}
            cryptoSymbol={quote.cryptoSymbol}
        />
    ) : null;
