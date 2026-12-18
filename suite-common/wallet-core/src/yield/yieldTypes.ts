import type { YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import type { EvmHexString } from '@suite-common/schemas/src/evm';
import type { Account, AllowanceTransactionType } from '@suite-common/wallet-types';
import type { NetworkSymbol } from '@trezor/network-module-types';

export const YIELD_FLOW_TYPES = ['deposit', 'withdraw', 'claim'] as const;
export const YIELD_FLOW_STEPS = ['wrap', 'approve', 'action', 'unwrap', 'complete'] as const;

export type YieldFlowType = (typeof YIELD_FLOW_TYPES)[number];
export type WrappedNativeFlowType = 'wrap' | 'unwrap';
export type YieldPositionFlowType = Exclude<YieldFlowType, 'claim'>;
export type YieldWithdrawOperation = 'withdraw' | 'redeem';
export type YieldPositionAction =
    { flowType: 'deposit' } | { flowType: 'withdraw'; operation: YieldWithdrawOperation };
export type YieldFlowStepId = (typeof YIELD_FLOW_STEPS)[number];
export type WrappedNativeStepId = Extract<YieldFlowStepId, 'wrap' | 'unwrap'>;
export type YieldApprovalOrigin = 'flow' | 'modify';

export type YieldFlowFormValues = {
    // Crypto/token amount — the single source of truth submitted to every yield thunk.
    amountInput: string;
    // Display-only fiat amount, kept in sync with amountInput; never submitted.
    fiatInput: string;
};

export type YieldFlowDisplayToken = {
    networkSymbol: NetworkSymbol;
    symbol: string;
    decimals: number;
    contractAddress?: string | null;
};

export type YieldFlowToken = YieldFlowDisplayToken & {
    balance: string;
};

export type YieldFlowResolvedData = {
    account: Account;
    vault: YieldDtoV2;
    token: YieldFlowToken;
    receiptToken: YieldFlowDisplayToken;
};

export type YieldGasReserve = {
    /** Covers the entry (wrap, approve, deposit) and exit (withdraw, unwrap) transactions. */
    recommended: string;
};

export type YieldNativeFeeStatus = 'insufficient' | 'below-recommended' | 'sufficient';

/** Whether a wrap amount keeps exactly the fee reserve behind, eats into it, or leaves more. */
export type WrapReserveStatus = 'kept' | 'below' | 'none';

export type YieldFlowCompleteValue = {
    token: YieldFlowDisplayToken;
    amount: string;
};

type YieldClaimUnsignedTransactionFee =
    | {
          gasPrice: string;
          maxFeePerGas?: never;
          maxPriorityFeePerGas?: never;
      }
    | {
          gasPrice?: never;
          maxFeePerGas: string;
          maxPriorityFeePerGas: string;
      };

export type YieldClaimUnsignedTransaction = {
    to: EvmHexString;
    data: EvmHexString;
    chainId: number;
    gasLimit: string;
    nonce: string;
} & YieldClaimUnsignedTransactionFee;

export type YieldApproveModalState = {
    amount: string;
    contractAddress: string;
    spender: string;
    txType: AllowanceTransactionType;
};

export type YieldPendingTransactionState = {
    type:
        AllowanceTransactionType | 'deposit' | 'withdraw' | 'redeem' | 'claim' | 'wrap' | 'unwrap';
    txid: string;
    amount: string;
    fee?: string;
    submittedAt?: number;
    isAmountUnlimited?: boolean;
    nonce?: number;
};

export type YieldFlowCompleteRewardItem = {
    token: YieldFlowDisplayToken;
    value: string;
    fiatValue?: string | null;
};
