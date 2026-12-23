import {
    type SellQuote,
    getSellTradeFromQuote,
    useChangeStringsExtractor,
} from '@suite-common/trading';
import { Text } from '@trezor/components';

type SellQuoteAmountProps = {
    quote: SellQuote;
};

export const SellQuoteAmount = ({ quote }: SellQuoteAmountProps) => {
    const { fromStringValue, toStringValue } = useChangeStringsExtractor(
        getSellTradeFromQuote(quote),
    );
    const displayValue = quote.requestedSide === 'crypto' ? toStringValue : fromStringValue;

    if (!displayValue) {
        return null;
    }

    return (
        <Text typographyStyle="body-sm-strong" data-testid="@trading/quote/amount">
            {displayValue}
        </Text>
    );
};
