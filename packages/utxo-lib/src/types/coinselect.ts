import type { ComposeFeePolicy, TransactionInputOutputSortingStrategy } from './compose';
import type { CoinSelectPaymentType } from './payments';

// Keeps the published `lib/types/coinselect` path working.
export type { CoinSelectPaymentType };

export interface CoinSelectOptions {
    txType: CoinSelectPaymentType;
    changeOutput?: CoinSelectOutput;
    dustThreshold?: number;
    longTermFeeRate?: number;
    own?: number;
    other?: number;
    coinbase?: number;

    /**
     * Fixed fee for (bitcoin-like) transaction, `finalFee = baseFee + (feeRate * size)`
     *
     * It is used for RBF and Cancel Transaction, where the new transaction must pay
     * for the chained transaction, as well as for its own bandwidth (see BIP-125 rules).
     */
    baseFee?: number;
    sortingStrategy: TransactionInputOutputSortingStrategy;
    feePolicy?: ComposeFeePolicy;
}

export interface CoinSelectInput {
    type: CoinSelectPaymentType;
    i: number;
    script: { length: number };
    value: bigint;
    confirmations: number;
    coinbase?: boolean;
    required?: boolean;
    own?: boolean;
    weight?: number;
}

export interface CoinSelectOutput {
    script: { length: number };
    value?: bigint;
    weight?: number;
}

export interface CoinSelectOutputFinal {
    script: { length: number };
    value: bigint;
}

export interface CoinSelectRequest extends CoinSelectOptions {
    inputs: CoinSelectInput[];
    outputs: CoinSelectOutput[];
    sendMaxOutputIndex: number;
    feeRate: number;
}

export type CoinSelectAlgorithm = (
    inputs: CoinSelectInput[],
    outputs: CoinSelectOutput[],
    feeRate: number,
    options: CoinSelectOptions,
) => CoinSelectResult;

export interface CoinSelectSuccess {
    fee: number;
    inputs: CoinSelectInput[];
    outputs: CoinSelectOutputFinal[];
}

export interface CoinSelectFailure {
    fee: number;
    inputs?: never;
    outputs?: never;
}

export type CoinSelectResult = CoinSelectSuccess | CoinSelectFailure;
