import { useSelector } from 'react-redux';

import { isTestnet } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { isNotNullOrUndefined } from '@trezor/utils';

import { selectBaseCurrency } from './walletSettingsReducer';

export const useDisplayBaseCurrency = (symbol: NetworkSymbol | undefined | null) => {
    const baseCurrencyCode = useSelector(selectBaseCurrency);

    return {
        shallDisplayBaseCurrency:
            isNotNullOrUndefined(symbol) && !isTestnet(symbol) && baseCurrencyCode !== symbol,
    };
};
