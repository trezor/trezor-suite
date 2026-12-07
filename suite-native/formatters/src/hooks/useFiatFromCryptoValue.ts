import { useSelector } from 'react-redux';

import { convertCryptoToFiatAmount } from '@suite-common/formatters';
import { type TokenAddress } from '@suite-common/tokens';
import {
    type FiatRatesRootState,
    type WalletSettingsRootState,
    selectFiatRateByAsset,
} from '@suite-common/wallet-core';
import { isTestnet, toFiatCurrency } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { convertTokenValueToDecimal } from '../utils';

type useFiatFromCryptoValueParams = {
    cryptoValue: string | null;
    symbol: NetworkSymbol;
    tokenAddress?: TokenAddress;
    tokenDecimals?: number;
    historicRate?: number;
    useHistoricRate?: boolean;
    isBalance?: boolean;
};

export const useFiatFromCryptoValue = ({
    cryptoValue,
    symbol,
    tokenAddress,
    historicRate,
    useHistoricRate,
    isBalance = false,
    tokenDecimals = 0,
}: useFiatFromCryptoValueParams) => {
    // A number stays equal across fetches with the same price, unlike the rate entry, whose
    // loading state and timestamps change on every fetch.
    const rate = useSelector((state: FiatRatesRootState & WalletSettingsRootState) => {
        const currentRate = selectFiatRateByAsset(state, symbol, tokenAddress);
        if (currentRate?.error) return undefined;

        return useHistoricRate ? historicRate : currentRate?.rate;
    });

    const isTestnetCoin = isTestnet(symbol);

    if (!cryptoValue || isTestnetCoin) return null;

    if (tokenAddress) {
        const decimalValue = convertTokenValueToDecimal(cryptoValue, tokenDecimals);

        // Zero balance always yields zero fiat regardless of rate — rate: 1 is a dummy (0 × n = 0).
        if (new BigNumber(decimalValue).isZero()) return toFiatCurrency({ amount: '0', rate: 1 });
        if (!rate) return null;

        return toFiatCurrency({ amount: decimalValue, rate });
    }

    if (!rate) return null;

    return convertCryptoToFiatAmount({
        amount: cryptoValue,
        symbol,
        isAmountInSats: !isBalance,
        rate,
    });
};
