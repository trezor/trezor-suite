import { FormattedCryptoAmount } from '@suite/amount';
import type { NetworkSymbolExtended } from '@suite-common/wallet-config';
import { type AmountUnit } from '@suite-common/wallet-utils';

interface CoinBalanceProps {
    value: string | AmountUnit; // Todo: `string` only for back compatibility
    symbol: NetworkSymbolExtended;
    showApproximation?: boolean;
    'data-testid'?: string;
}

export const CoinBalance = ({
    value,
    symbol,
    showApproximation,
    'data-testid': dataTestId = '@dashboard',
}: CoinBalanceProps) => (
    <FormattedCryptoAmount
        value={value}
        networkSymbol={symbol}
        isCompact
        showApproximation={showApproximation}
        data-testid={`${dataTestId}/coin-balance/value-${symbol}`}
    />
);
