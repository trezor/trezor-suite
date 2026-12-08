import { useSelector } from 'react-redux';

import { BaseCurrencyValue, FormattedCryptoAmount } from '@suite/amount';
import { type TokenAddress } from '@suite-common/tokens';
import {
    type FiatRatesRootState,
    type WalletSettingsRootState,
    selectFiatFromCryptoValue,
    useDisplayBaseCurrency,
} from '@suite-common/wallet-core';
import { convertAmountSubunitsToUnits, formatNetworkAmount } from '@suite-common/wallet-utils';
import { Column } from '@trezor/components';
import { type TokenInfo } from '@trezor/connect';
import { type NetworkSymbol } from '@trezor/network-module-types';

type State = FiatRatesRootState & WalletSettingsRootState;

/** The parts of a composed transaction that the summary shows, in the smallest units. */
export type TotalSentTransaction = {
    totalSpent: string;
    fee: string;
    token?: TokenInfo;
};

type TotalSentFeeContentProps = {
    transaction: TotalSentTransaction;
    networkSymbol: NetworkSymbol;
};

export function TotalSentFeeContent({ transaction, networkSymbol }: TotalSentFeeContentProps) {
    const { shallDisplayBaseCurrency } = useDisplayBaseCurrency(networkSymbol);

    const tokenInfo = transaction.token;
    const feeAmount = formatNetworkAmount(transaction.fee, networkSymbol);
    const tokenAmount = tokenInfo
        ? convertAmountSubunitsToUnits(transaction.totalSpent, tokenInfo.decimals)
        : '0';
    const tokenFiatAmount = useSelector((state: State) =>
        selectFiatFromCryptoValue(
            state,
            tokenAmount,
            networkSymbol,
            tokenInfo?.contract as TokenAddress,
        ),
    );
    const feeFiatAmount = useSelector((state: State) =>
        selectFiatFromCryptoValue(state, feeAmount, networkSymbol),
    );

    if (tokenInfo) {
        const totalFiatIncludingFee =
            shallDisplayBaseCurrency && tokenFiatAmount && feeFiatAmount
                ? tokenFiatAmount.plus(feeFiatAmount)
                : null;

        return (
            <Column alignItems="flex-end" gap={4}>
                <FormattedCryptoAmount
                    disableHiddenPlaceholder
                    value={feeAmount}
                    networkSymbol={networkSymbol}
                />
                {totalFiatIncludingFee !== null && (
                    <BaseCurrencyValue
                        disableHiddenPlaceholder
                        shouldConvert={false}
                        amount={totalFiatIncludingFee.toFixed()}
                        symbol={networkSymbol}
                    />
                )}
            </Column>
        );
    }

    if (shallDisplayBaseCurrency) {
        return (
            <BaseCurrencyValue
                disableHiddenPlaceholder
                amount={formatNetworkAmount(transaction.totalSpent, networkSymbol)}
                symbol={networkSymbol}
            />
        );
    }

    return null;
}
