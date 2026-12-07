import { useSelector } from 'react-redux';

import { type WalletSettingsRootState, selectIsAmountInSats } from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';

export const useCryptoAmountMaxDecimals = (
    symbol: NetworkSymbol | undefined,
    decimals: number | undefined,
) => {
    const isAmountInSats = useSelector((state: WalletSettingsRootState) =>
        selectIsAmountInSats(state, symbol),
    );

    return isAmountInSats ? 0 : decimals;
};
