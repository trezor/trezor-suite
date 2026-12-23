import { type SellQuote } from '@suite-common/trading';

import { RequestedAmountShortfallNote } from '../../../components/RequestedAmountShortfallNote/RequestedAmountShortfallNote';

type SellQuoteShortfallNoteProps = {
    quote: SellQuote;
};

export const SellQuoteShortfallNote = ({ quote }: SellQuoteShortfallNoteProps) =>
    quote.shortfall ? <RequestedAmountShortfallNote shortfall={quote.shortfall} /> : null;
