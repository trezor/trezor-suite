import {
    type BuyQuote,
    getBuyTradeFromQuote,
    useChangeStringsExtractor,
} from '@suite-common/trading';
import { Text } from '@trezor/components';

type BuyQuoteAmountProps = {
    quote: BuyQuote;
};

export const BuyQuoteAmount = ({ quote }: BuyQuoteAmountProps) => {
    const { fromStringValue, toStringValue } = useChangeStringsExtractor(
        getBuyTradeFromQuote(quote),
    );

    // The amount of the side the user did not type.
    const displayValue = quote.requestedSide === 'crypto' ? fromStringValue : toStringValue;

    if (!displayValue) {
        return null;
    }

    return (
        <Text typographyStyle="body-sm-strong" data-testid="@trading/quote/amount">
            {displayValue}
        </Text>
    );
};
