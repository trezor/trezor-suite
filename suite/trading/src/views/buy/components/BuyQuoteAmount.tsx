import { type BuyTrade } from 'invity-api';

import { useChangeStringsExtractor, useTradingRequestedSide } from '@suite-common/trading';
import { Text } from '@trezor/components';

type BuyQuoteAmountProps = {
    quote: BuyTrade;
};

export const BuyQuoteAmount = ({ quote }: BuyQuoteAmountProps) => {
    const { fromStringValue, toStringValue } = useChangeStringsExtractor(quote);
    const requestedSide = useTradingRequestedSide(quote);

    const displayValue = requestedSide === 'to' ? fromStringValue : toStringValue;

    if (!displayValue) {
        return null;
    }

    return (
        <Text typographyStyle="body-sm-strong" data-testid="@trading/quote/amount">
            {displayValue}
        </Text>
    );
};
