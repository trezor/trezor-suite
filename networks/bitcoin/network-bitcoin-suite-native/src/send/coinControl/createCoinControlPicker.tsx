import type { FetchBitcoinUtxoTransactionsDep } from '@trezor/network-bitcoin-suite-common';
import type { BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import type {
    CoinControlPicker,
    CoinControlPickerProps,
} from '@trezor/network-module-suite-native-types';

import { CoinControlPicker as BitcoinCoinControlPicker } from './CoinControlPicker';

export type CoinControlPickerDeps = FetchBitcoinUtxoTransactionsDep;

export const createCoinControlPicker = (
    deps: CoinControlPickerDeps,
): CoinControlPicker<BitcoinNetworkSymbol> => {
    const CoinControlPickerWithDeps = (props: CoinControlPickerProps<BitcoinNetworkSymbol>) => (
        <BitcoinCoinControlPicker
            {...props}
            fetchBitcoinUtxoTransactions={deps.fetchBitcoinUtxoTransactions}
        />
    );

    return CoinControlPickerWithDeps;
};
