import type { FunctionComponent } from 'react';

import type { Locale } from '@suite-common/locale';
import type { SearchOutputLabels } from '@suite-common/transaction-search';
import type { Account, UtxoSorting } from '@suite-common/wallet-types';
import type { WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';

export type CoinControlUtxo = NonNullable<Account['utxo']>[number];

export type CoinControlComposedInput = {
    prev_hash: string;
    prev_index: number;
    amount?: string | number;
};

/** What the send form knows about the selection of coins, and how it changes it. */
export type CoinControlSelection = {
    allUtxosSelected: boolean;
    composedInputs: readonly CoinControlComposedInput[];
    dustUtxos: CoinControlUtxo[];
    isCoinControlEnabled: boolean;
    lowAnonymityUtxos: CoinControlUtxo[];
    selectedUtxos: CoinControlUtxo[];
    selectedUtxoOutpoints: ReadonlySet<string>;
    spendableUtxos: CoinControlUtxo[];
    coinjoinRegisteredUtxos: CoinControlUtxo[];
    utxoSorting?: UtxoSorting;
    selectUtxoSorting: (sorting: UtxoSorting) => void;
    toggleCheckAllUtxos: () => void;
    toggleCoinControl: () => void;
    toggleUtxoSelection: (utxo: CoinControlUtxo) => void;
};

export type CoinControlPickerProps<TNetworkSymbol extends string = NetworkSymbol> = {
    networkSymbol: NetworkSymbol & TNetworkSymbol;
    account: Account;
    selection: CoinControlSelection;
    /** The amount of each output as it is typed in the form. */
    outputAmounts: readonly string[];
    /** The type of the amount error of each output, undefined where the amount is valid. */
    outputAmountErrorTypes: readonly (string | undefined)[];
    isLoading: boolean;
    outputLabels: SearchOutputLabels;
    /** The stored transactions of the account, the source of each coin's details. */
    transactions: readonly WalletAccountTransaction[];
    /** Undefined for an account that does not mix its coins. */
    targetAnonymity: number | undefined;
    locale: Locale;
    onClose: () => void;
};

/** The coin picker the shared send form shows, until each network owns its whole send form. */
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
