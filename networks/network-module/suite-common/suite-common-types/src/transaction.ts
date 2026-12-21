import type { BaseCurrencyCode, TokenInfo } from '@trezor/blockchain-link-types';
import type {
    AccountAddress,
    AccountTransaction,
    AccountUtxo,
    PrecomposedTransactionErrorCardano as PrecomposedTransactionCardanoConnectResponseError,
    PrecomposedTransactionFinalCardano as PrecomposedTransactionCardanoConnectResponseFinal,
    PrecomposedTransactionNonFinalCardano as PrecomposedTransactionCardanoConnectResponseNonFinal,
    PrecomposeResultError as PrecomposedTransactionConnectResponseError,
    PrecomposeResultFinal as PrecomposedTransactionConnectResponseFinal,
    PrecomposeResultNonFinal as PrecomposedTransactionConnectResponseNonFinal,
} from '@trezor/connect-common';
import type { StaticSessionId } from '@trezor/device-utils';
import type { NetworkSymbol } from '@trezor/network-module-types';
import type { ObjectValues, RequiredKey } from '@trezor/type-utils';

import type { AccountDescriptor } from './AccountDescriptor';

export type { PrecomposedTransactionFinalCardano } from '@trezor/connect-common';

export const COMMON_PRECOMPOSE_ERRORS = {
    AMOUNT_NOT_ENOUGH_CURRENCY_FEE: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
    AMOUNT_IS_NOT_ENOUGH: 'AMOUNT_IS_NOT_ENOUGH',
    AMOUNT_IS_TOO_LOW: 'AMOUNT_IS_TOO_LOW',
    AMOUNT_IS_LESS_THAN_RESERVE: 'AMOUNT_IS_LESS_THAN_RESERVE',
    REMAINING_BALANCE_LESS_THAN_RENT: 'REMAINING_BALANCE_LESS_THAN_RENT',
    AMOUNT_NOT_ENOUGH_CURRENCY_FEE_WITH_ETH_AMOUNT:
        'AMOUNT_NOT_ENOUGH_CURRENCY_FEE_WITH_ETH_AMOUNT',
    TR_STAKE_TX_PREPARATION_FAILED: 'TR_STAKE_TX_PREPARATION_FAILED',
    TR_STAKE_SOL_STAKED_BALANCE_CHANGED: 'TR_STAKE_SOL_STAKED_BALANCE_CHANGED',
    TR_STAKE_SOL_FEE_ESTIMATE_INVALID: 'TR_STAKE_SOL_FEE_ESTIMATE_INVALID',
    TR_STAKE_SOL_NOTHING_TO_CLAIM: 'TR_STAKE_SOL_NOTHING_TO_CLAIM',
    AMOUNT_IS_NOT_IN_RANGE_DECIMALS: 'AMOUNT_IS_NOT_IN_RANGE_DECIMALS',
    CUSTOM_PRIORITY_HIGHER_THAN_MAX: 'CUSTOM_PRIORITY_HIGHER_THAN_MAX',
    CUSTOM_FEE_LIMIT_BELOW_RECOMMENDED: 'CUSTOM_FEE_LIMIT_BELOW_RECOMMENDED',
} as const satisfies Record<string, string>;

/**
 * @trezor/suite (packages/suite) errors
 */
export const SUITE_PRECOMPOSE_ERRORS = {
    ...COMMON_PRECOMPOSE_ERRORS,
    TR_NOT_ENOUGH_SELECTED: 'TR_NOT_ENOUGH_SELECTED',
    TR_NOT_ENOUGH_ANONYMIZED_FUNDS_WARNING: 'TR_NOT_ENOUGH_ANONYMIZED_FUNDS_WARNING',
    TR_GENERIC_ERROR_TITLE: 'TR_GENERIC_ERROR_TITLE',
    TR_STELLAR_SIMULATION_FAILED: 'TR_STELLAR_SIMULATION_FAILED',
    TR_STELLAR_RECIPIENT_MISSING_TRUSTLINE: 'TR_STELLAR_RECIPIENT_MISSING_TRUSTLINE',
} as const satisfies Record<string, string>;

type SuitePrecomposeError = ObjectValues<typeof SUITE_PRECOMPOSE_ERRORS>;

/**
 * @suite-native/* errors
 */
export const SUITE_NATIVE_PRECOMPOSE_ERRORS = {
    ...COMMON_PRECOMPOSE_ERRORS,
    TR_STAKE_NOT_ENOUGH_FUNDS: 'TR_STAKE_NOT_ENOUGH_FUNDS',
} as const satisfies Record<string, string>;

type SuiteNativePrecomposeError = ObjectValues<typeof SUITE_NATIVE_PRECOMPOSE_ERRORS>;

type PrecomposeError = SuiteNativePrecomposeError | SuitePrecomposeError;

// extend errors from @trezor/connect + @trezor/utxo-lib with errors from sendForm actions
type PrecomposedTransactionErrorExtended =
    | PrecomposedTransactionConnectResponseError
    | {
          type: 'error';
          error: PrecomposeError;
      };

type PrecomposedTransactionCardanoNonFinal =
    PrecomposedTransactionCardanoConnectResponseNonFinal & {
        max?: string;
        feeLimit?: string;
        estimatedFeeLimit?: string;
        token?: TokenInfo;
    };

export type BaseCurrencyOption = { value: BaseCurrencyCode | ''; label: string };

export type Output = {
    type: 'payment' | 'opreturn';
    address: string;
    // Onchain hex address a named input (e.g. ENS) resolved to, if any. The user-typed
    // name stays on `address`; composing/signing uses this resolved value when present.
    resolvedAddress?: string;
    amount: string;
    fiat: string;
    currency: BaseCurrencyOption;
    label?: string;
    token: string | null;
    dataHex?: string; // bitcoin opreturn/ethereum data
    dataAscii?: string; // bitcoin opreturn/ethereum data
};

type ComposeError = {
    estimatedTransaction?: PrecomposedTransactionFinal;
    errorMessage?: {
        id: PrecomposeError;
        values?: Record<string, string>;
    };
};

export type PrecomposedTransactionError = PrecomposedTransactionErrorExtended & ComposeError;

type PrecomposedTransactionCardanoError = PrecomposedTransactionCardanoConnectResponseError &
    ComposeError;

export type SolanaTxMeta = {
    deviceAmountLamports: string;
    feeLamports: string;
    rentLamports: string;
    feeIncludingRentLamports: string;
    lastValidBlockHeight?: number;
};

type PrecomposedTransactionNonFinal = PrecomposedTransactionConnectResponseNonFinal & {
    max: string | undefined;
    feeLimit?: string;
    estimatedFeeLimit?: string;
    token?: TokenInfo;
    energyConsumed?: number;
    accountActivationFee?: string;
    memoFee?: string;
    burnedFee?: string;
    solanaTxMeta?: SolanaTxMeta;
    isDeviceReviewOnly?: boolean;
};

// base of PrecomposedTransactionFinal
type PrecomposedTransactionBase = PrecomposedTransactionConnectResponseFinal & {
    max?: string;
    feeLimit?: string;
    estimatedFeeLimit?: string;
    token?: TokenInfo;
    energyConsumed?: number;
    accountActivationFee?: string;
    memoFee?: string;
    burnedFee?: string;
    /** override the network's native token
     * used with EVMs that are used via Connect, but not natively supported in Suite */
    nativeToken?: TokenInfo;
    isTokenKnown?: boolean;
    createdTimestamp?: number;
    maxFeePerGas?: string;
    maxPriorityFeePerGas?: string;
    solanaTxMeta?: SolanaTxMeta;
    isDeviceReviewOnly?: boolean;
};

// base of PrecomposedTransactionFinal
export type PrecomposedTransactionCardanoFinal =
    PrecomposedTransactionCardanoConnectResponseFinal & {
        max?: string;
        feeLimit?: string;
        estimatedFeeLimit?: string;
        token?: TokenInfo;
        createdTimestamp?: number;
    };

export type RbfTransactionType = 'bump-fee' | 'cancel';

export type PrecomposedTransactionFinalBumpFeeRbf = PrecomposedTransactionBase & {
    rbfType: 'bump-fee';
    prevTxid: string;
    feeDifference: string;
    // Native RBF is a firmware feature to recognize an RBF transaction and simplify transaction review flow.
    useNativeRbf: boolean;
};

export type PrecomposedTransactionFinalCancelRbf = PrecomposedTransactionBase & {
    rbfType: 'cancel';
    prevTxid: string;
};

// Strict distinction between Normal-Tx and Bump-Fee-Tx / Cancel-Tx
export type PrecomposedTransactionFinal =
    | PrecomposedTransactionBase
    | PrecomposedTransactionFinalBumpFeeRbf
    | PrecomposedTransactionFinalCancelRbf;

export type PrecomposedTransaction =
    PrecomposedTransactionError | PrecomposedTransactionNonFinal | PrecomposedTransactionFinal;

export type PrecomposedTransactionCardano =
    | PrecomposedTransactionCardanoError
    | PrecomposedTransactionCardanoNonFinal
    | PrecomposedTransactionCardanoFinal;

export type GeneralPrecomposedTransaction = PrecomposedTransaction | PrecomposedTransactionCardano;

export type GeneralPrecomposedTransactionFinal = Extract<
    GeneralPrecomposedTransaction,
    { type: 'final' }
>;

export type PrecomposedLevels = Record<string, PrecomposedTransaction>;

export type PrecomposedLevelsCardano = Record<string, PrecomposedTransactionCardano>;

export type GeneralPrecomposedLevels = PrecomposedLevels | PrecomposedLevelsCardano;

export interface RbfTransactionParamsBitcoin {
    type: 'bitcoin';
    txid: string;
    utxo: AccountUtxo[]; // original utxo used by this transaction
    outputs: Array<
        | {
              type: 'payment' | 'change';
              address: string;
              amount: string;
              formattedAmount: string;
              token?: undefined;
          }
        | {
              type: 'opreturn';
              dataHex: string;
              dataAscii: string;
          }
    >;
    changeAddress?: AccountAddress; // original change address
    feeRate: string; // original fee rate
    baseFee: number; // original fee
    locktime?: number;
}

export interface RbfTransactionParamsEthereum {
    type: 'ethereum';
    txid: string;
    outputs: Array<{
        type: 'payment';
        address: string;
        amount: string;
        formattedAmount: string;
        token?: string;
    }>;
    ethereumNonce: number;
    transactionData: string;
    gasPrice: string;
    maxFeePerGas: string;
    maxPriorityFeePerGas: string;
}

export type RbfTransactionParams = RbfTransactionParamsBitcoin | RbfTransactionParamsEthereum;

export interface WalletAccountTransaction extends AccountTransaction {
    deviceState: StaticSessionId;
    descriptor: AccountDescriptor;
    symbol: NetworkSymbol;
    rbfParams?: RbfTransactionParams;
    /**
     * prepending txs have deadline (blockHeight) when they should be removed from UI
     */
    deadline?: number;
}

export type WalletAccountTransactionWithRequiredRbfParams = RequiredKey<
    WalletAccountTransaction,
    'rbfParams'
>;

export const isFinalPrecomposedTransaction = (
    tx?: GeneralPrecomposedTransaction,
): tx is PrecomposedTransactionFinal => !!tx && tx.type === 'final';
