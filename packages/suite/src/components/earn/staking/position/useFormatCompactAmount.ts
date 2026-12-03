import { useFormatters } from '@suite-common/formatters';
import { type NetworkSymbol } from '@trezor/network-module-types';

// An amount of the network in the compact balance format, with its symbol.
export const useFormatCompactAmount = (symbol: NetworkSymbol) => {
    const { CryptoAmountFormatter } = useFormatters();

    return (amount: string) =>
        CryptoAmountFormatter.format(amount, {
            symbol,
            isBalance: true,
            withSymbol: true,
            formatStyle: 'compact-balance',
        });
};
