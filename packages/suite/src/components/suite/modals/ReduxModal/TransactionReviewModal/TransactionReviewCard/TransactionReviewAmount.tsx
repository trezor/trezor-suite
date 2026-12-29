import { BaseCurrencyValue, FormattedCryptoAmount } from '@suite/amount';
import { type TokenAddress } from '@suite-common/tokens';
import { useDisplayBaseCurrency } from '@suite-common/wallet-core';
import { convertAmountSubunitsToUnits, formatNetworkAmount } from '@suite-common/wallet-utils';
import { Column, Text } from '@trezor/components';
import { type TokenInfo } from '@trezor/connect';

import { useTransactionReviewCard } from './TransactionReviewCardContext';

type TransactionReviewAmountProps = {
    /** In the smallest unit of the token, or of the network's currency without one. */
    value: string;
    token?: TokenInfo;
};

export const TransactionReviewAmount = ({ value, token }: TransactionReviewAmountProps) => {
    const { networkSymbol, isFiatVisible } = useTransactionReviewCard();
    const { shallDisplayBaseCurrency } = useDisplayBaseCurrency(networkSymbol);

    const formattedValue = token
        ? convertAmountSubunitsToUnits(value, token.decimals)
        : formatNetworkAmount(value, networkSymbol);

    return (
        <Column alignItems="flex-end">
            <FormattedCryptoAmount
                data-testid="@modal/crypto-amount"
                disableHiddenPlaceholder
                value={formattedValue}
                networkSymbol={networkSymbol}
                contractAddress={token?.contract}
                isTabular={false}
            />
            {shallDisplayBaseCurrency && isFiatVisible && (
                <Text intent="neutral" priority="secondary" data-testid="@modal/fiat-amount">
                    <BaseCurrencyValue
                        disableHiddenPlaceholder
                        amount={formattedValue}
                        tokenAddress={token?.contract as TokenAddress}
                        symbol={networkSymbol}
                    />
                </Text>
            )}
        </Column>
    );
};
