import type { FunctionComponent } from 'react';

import type { Account } from '@suite-common/wallet-types';
import type { NetworkSymbol } from '@trezor/network-module-types';

export type CoinControlUtxo = NonNullable<Account['utxo']>[number];

export type CoinControlPickerProps<TNetworkSymbol extends string = NetworkSymbol> = {
    networkSymbol: NetworkSymbol & TNetworkSymbol;
    accountKey: Account['key'];
    deviceStaticSessionId: Account['deviceState'];
    utxos: CoinControlUtxo[];
    selectedUtxos: CoinControlUtxo[];
    /** What the form is about to send, in the smallest unit of the network. */
    amount?: string;
    onSubmit: (selectedUtxos: CoinControlUtxo[]) => void;
    onClear: () => void;
};

/** The coin picker the shared send form opens, until each network owns its whole send form. */
export type CoinControlPicker<TNetworkSymbol extends string = NetworkSymbol> = FunctionComponent<
    CoinControlPickerProps<TNetworkSymbol>
>;

/** @serviceContract */
export type GetCoinControlPicker = (networkSymbol: NetworkSymbol) => CoinControlPicker | null;

export type GetCoinControlPickerDep = {
    getCoinControlPicker: GetCoinControlPicker;
};

export const injectGetCoinControlPicker = (services: any): GetCoinControlPickerDep => ({
    getCoinControlPicker: services.getCoinControlPicker,
});

/** @serviceContract */
export type HasCoinControl = (networkSymbol: NetworkSymbol) => boolean;

export type HasCoinControlDep = {
    hasCoinControl: HasCoinControl;
};

export const injectHasCoinControl = (services: any): HasCoinControlDep => ({
    hasCoinControl: services.hasCoinControl,
});
