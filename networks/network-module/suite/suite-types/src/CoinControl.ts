import type { FunctionComponent, ReactNode } from 'react';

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

export type CoinControlPaginationProps = {
    currentPage: number;
    totalItems: number;
    perPage: number;
    onPageSelected: (page: number) => void;
};

export type CoinControlPickerProps<TNetworkSymbol extends string = NetworkSymbol> = {
    networkSymbol: NetworkSymbol & TNetworkSymbol;
    account: Account;
    selection: CoinControlSelection;
    /** Sum of the output amounts as they are typed in the form. */
    totalOutputs: number;
    isLoading: boolean;
    hasAmountError: boolean;
    hasNotEnoughFundsSelectedError: boolean;
    outputLabels: SearchOutputLabels;
    renderPagination: (props: CoinControlPaginationProps) => ReactNode;
    renderTransactionTimestamp: (transaction: WalletAccountTransaction) => ReactNode;
    renderUtxoAnonymity: (anonymity: number) => ReactNode;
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
