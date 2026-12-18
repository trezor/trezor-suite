import { useSelector } from 'react-redux';

import {
    type WalletSettingsRootState,
    selectIsAmountInSats,
    selectIsBaseCurrencyInSats,
} from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { decimalTransformer, integerTransformer } from '@trezor/utils';

export { decimalTransformer, integerTransformer } from '@trezor/utils';

export const useAmountInputTransformers = (symbol: NetworkSymbol | undefined) => {
    const isAmountInSats = useSelector((state: WalletSettingsRootState) =>
        selectIsAmountInSats(state, symbol),
    );
    const isBaseCurrencyInSats = useSelector(selectIsBaseCurrencyInSats);

    return {
        cryptoAmountTransformer: isAmountInSats ? integerTransformer : decimalTransformer,
        fiatAmountTransformer: isBaseCurrencyInSats ? integerTransformer : decimalTransformer,
    };
};
