import type { ComposeOutput, FeeLevel, PROTO, TokenInfo } from '@trezor/connect';
import type { WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type Branded } from '@trezor/type-utils';

/**
 * Target is the unified term for both Inputs and Outputs on the transaction.
 */
export type TxTargetId = string | Branded<'TxTargetId'>;
export const asTxTargetId = (value: string) => value as TxTargetId;

export interface FeeInfo {
    blockHeight: number; // when fee info was updated; 0 = never
    blockTime: number; // how often block is mined
    minFee: number;
    maxFee: number;
    minPriorityFee: number; // eth minimum max priority fee
    dustLimit?: number; // coin dust limit
    feeLimit?: number; // eth gas limit
    levels: FeeLevel[]; // fee levels are predefined in @trezor/connect > trezor-firmware/common
}

export type FeesStatus = 'preloaded' | 'loading' | 'loaded' | 'error';

export type FeesState = Partial<
    Record<
        NetworkSymbol,
        {
            status: FeesStatus;
            data?: FeeInfo;
        }
    >
>;

export type EthTransactionData = {
    token?: TokenInfo;
    chainId: number;
    to: string;
    amount: string;
    data?: string;
    gasLimit: string;
    gasPrice?: string;
    maxFeePerGas?: string;
    maxPriorityFeePerGas?: string;
    nonce: string;
    payment_req?: PROTO.PaymentRequest;
};

export type ExternalOutput = Exclude<ComposeOutput, { type: 'opreturn' } | { address_n: number[] }>;

export type EvmTransactionPurpose =
    | 'transfer'
    | 'approve'
    | 'revoke'
    | 'unknown'
    | 'deposit'
    | 'withdraw'
    | 'redeem'
    | 'claim'
    | 'wrap'
    | 'unwrap'
    | '';

export interface ChainedTransactions {
    own: WalletAccountTransaction[];
    others: WalletAccountTransaction[];
}

export type TransactionType = Pick<WalletAccountTransaction, 'type'>['type'];

export type ExportFileType = 'csv' | 'pdf' | 'json';

export type ExcludedUtxos = Record<string, 'low-anonymity' | 'dust' | undefined>;

export type FeeLevelLabel = FeeLevel['label'];
