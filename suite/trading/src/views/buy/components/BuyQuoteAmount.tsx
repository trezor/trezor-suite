import { useFormatters } from '@suite-common/formatters';
import { type BuyQuote, useFormatCryptoValueBySymbol } from '@suite-common/trading';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { Text } from '@trezor/components';
import { BigNumber } from '@trezor/utils';

type BuyQuoteAmountProps = {
    quote: BuyQuote;
};

export const BuyQuoteAmount = ({ quote }: BuyQuoteAmountProps) => {
    const { BaseCurrencyAmountFormatter } = useFormatters();
    const formatCrypto = useFormatCryptoValueBySymbol();
    const displayValue =
        quote.requestedSide === 'crypto'
            ? BaseCurrencyAmountFormatter.format(
                  asBaseCurrencyAmount(new BigNumber(quote.fiatAmount)),
                  { currency: quote.fiatCurrency },
              )
            : formatCrypto(quote.cryptoAmount, quote.cryptoSymbol);

    if (!displayValue) {
        return null;
    }

    return (
        <Text typographyStyle="body-sm-strong" data-testid="@trading/quote/amount">
            {displayValue}
        </Text>
    );
};
