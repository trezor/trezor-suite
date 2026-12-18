import { FormattedCryptoAmount } from '@suite/amount';
import { Row } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

type CryptoAmountProps = {
    amount: string;
    networkSymbol?: NetworkSymbol;
    contractAddress?: string;
};

export const CryptoAmount = ({ amount, networkSymbol, contractAddress }: CryptoAmountProps) => (
    <Row alignItems="center" data-testid="@trading/form/info/crypto-amount">
        <FormattedCryptoAmount
            value={amount}
            networkSymbol={networkSymbol}
            contractAddress={contractAddress}
            data-testid="@trading/offers/quote/crypto-amount"
        />
    </Row>
);
