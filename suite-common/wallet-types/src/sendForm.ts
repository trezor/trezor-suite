import { type CryptoId } from 'invity-api';

import type { AccountUtxo, FeeLevel } from '@trezor/connect';
import type { Output, RbfTransactionParams } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { type AccountKey } from './account';

export type FormOptions =
    | 'broadcast'
    | 'utxoSelection'
    | 'bitcoinLocktime'
    | 'transactionData'
    | 'ethereumNonce'
    | 'destinationTag';

export type UtxoSorting = 'newestFirst' | 'oldestFirst' | 'smallestFirst' | 'largestFirst';

export type TronStakingVoteAllocation = {
    address: string;
    votes: string;
};

export type TronStakingFormState =
    | { kind: 'freeze' | 'unstake'; resource: 'bandwidth' | 'energy' }
    | { kind: 'vote'; votes: string; allocations: TronStakingVoteAllocation[] }
    | { kind: 'withdraw' }
    | { kind: 'claim' };

export type FormStateTradingCryptoCurrency = {
    cryptoId: CryptoId | undefined;
    accountKey: AccountKey | undefined;
    symbol: NetworkSymbol;
    contractAddress?: string;
    amount: string;
};

export type FormStateTradingFiatCurrency = {
    amount: string;
    fiatCurrency: string;
};

type FormStateTradingDefault = {
    activeSection: 'sell' | 'exchange';
    isSlip24Active: boolean;
};

type FormStateTradingCommon = {
    recipientName: string;
    send: FormStateTradingCryptoCurrency;
    isSlip24Active: boolean;
};

export type FormStateTradingSell = {
    activeSection: 'sell';
    receive: FormStateTradingFiatCurrency;
} & FormStateTradingCommon;

export type FormStateTradingExchange = {
    activeSection: 'exchange';
    receive: FormStateTradingCryptoCurrency;
    receiveAddress?: string;
} & FormStateTradingCommon;

export type FormStateTrading =
    FormStateTradingSell | FormStateTradingExchange | FormStateTradingDefault;

export type FormStateTxType = 'send' | 'trade' | 'stake' | 'yield';

export interface FormState {
    txType?: FormStateTxType;
    outputs: Output[]; // output arrays, each element is corresponding with single Output item
    setMaxOutputId?: number;
    selectedFee?: FeeLevel['label'];
    feePerUnit: string; // bitcoin/ethereum/ripple custom fee field (satB/gasPrice/drops)
    maxPriorityFeePerGas?: string; // ethereum eip1559 only
    maxFeePerGas?: string; // ethereum eip1559 only
    feeLimit: string; // ethereum: gas limit; tron: fee_limit cap in SUN for TRC-20 transfers
    estimatedFeeLimit?: string; // ethereum: estimated gas limit; tron: estimated fee_limit cap in SUN for TRC-20 transfers

    /**
     * Fee that was paid by chained transactions. To perform RBF transaction (bump fee or cancel)
     * we must pay higher fee than all previous transactions + its own relay fee (see BIP-125 rules)
     *
     * This is passed down to `utxo-lib` as `baseFee` parameter (see `CoinSelectOptions`).
     */
    baseFee?: number;

    // advanced form inputs
    options: FormOptions[];
    bitcoinLocktimeBlockHeight?: string;
    bitcoinLocktimeDatetime?: string;
    ethereumNonce?: string; // TODO: ethereum RBF
    ethereumAdjustGasLimit?: string; // if used, final gas limit = estimated limit * ethereumAdjustGasLimit
    ethereumFixedGasLimit?: string; // if used, gas limit is not estimated and this value is used instead
    transactionData?: string; // used for solana serialized txn from trading api, ethereum, tron txn hex data or bitcoin psbt hex data
    destinationTag?: string; // For Ripple, Stellar, Solana, and Tron
    tronStaking?: TronStakingFormState;
    rbfParams?: RbfTransactionParams;
    isCoinControlEnabled: boolean;
    hasCoinControlBeenOpened: boolean;
    anonymityWarningChecked?: boolean;
    selectedUtxos: AccountUtxo[];
    utxoSorting?: UtxoSorting;
    trading?: FormStateTrading;
}
