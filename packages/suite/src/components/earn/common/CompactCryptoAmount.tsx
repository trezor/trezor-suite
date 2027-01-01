import { useFormatters } from '@suite-common/formatters';
import { type TokenSymbol } from '@suite-common/tokens';
import { type NetworkSymbol } from '@trezor/network-module-types';

type CompactCryptoAmountProps = {
    value: string;
    symbol: NetworkSymbol | TokenSymbol;
    tokenDecimals?: number;
};

/**
 * An amount in the compact balance format, with its symbol. Rendered by the formatter rather than
 * from a formatted string, so discreet mode hides the `M`, `B` and `<` that tell its magnitude.
 */
export const CompactCryptoAmount = ({ value, symbol, tokenDecimals }: CompactCryptoAmountProps) => {
    const { CryptoAmountFormatter } = useFormatters();

    return (
        <CryptoAmountFormatter
            value={value}
            symbol={symbol}
            isBalance
            formatStyle="compact-balance"
            tokenDecimals={tokenDecimals}
        />
    );
};
