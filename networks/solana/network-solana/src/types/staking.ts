import type {
    Account,
    Address,
    ClusterUrl,
    RpcFromTransport,
    RpcTransportFromClusterUrl,
    SolanaRpcApiFromTransport,
    Transaction,
    TransactionMessage,
    TransactionMessageWithBlockhashLifetime,
    TransactionMessageWithFeePayer,
    TransactionWithLifetime,
    TransactionWithinSizeLimit,
} from '@solana/kit';
import type { StakeStateAccount } from '@solana-program/stake';

import type { Network } from '../constants';

export type PriorityFees = {
    computeUnitPrice: bigint;
    computeUnitLimit: number;
};

export type TransactionShim = {
    addSignature(signerPubKey: string, signatureHex: string): void;
    serializeMessage(): string;
    serialize(): string;
};

export type SolanaSourceStakeAccount = {
    address: string;
    /** What the transaction takes from the account: its whole stake, the part split off, or the withdrawn balance. */
    lamports: string;
};

export type SolanaTxMeta = {
    deviceAmountLamports: string;
    feeLamports: string;
    rentLamports: string;
    feeIncludingRentLamports: string;
    hasSplitInstruction: boolean;
    lastValidBlockHeight: number;
    /** The existing stake accounts the transaction draws on; none for a stake, which creates its own. */
    sourceStakeAccounts: readonly SolanaSourceStakeAccount[];
};

export type Fee = {
    feePerUnit: string;
    feePerTx?: string;
    feeLimit?: string;
};

export interface PrepareStakeSolTxParams {
    from: string;
    amount: string;
    connection: Connection;
    validator: Address;
    estimatedFee?: Fee;
    // Everstake Wallet SDK source, identifies the integrating app for TVL attribution.
    source?: string;
}

export type PrepareUnstakeSolTxParams = PrepareStakeSolTxParams & {
    /** The vote accounts whose stake accounts the unstake may deactivate; the Everstake ones by default. */
    voteAccounts?: readonly string[];
};

export type PrepareClaimSolTxParams = Omit<PrepareUnstakeSolTxParams, 'amount' | 'validator'>;

export type PrepareStakeSolTxErrorCode =
    | 'INSUFFICIENT_ACTIVE_STAKE'
    | 'INVALID_FEE'
    | 'INVALID_SPLIT'
    | 'NO_CLAIMABLE_STAKE'
    | 'UNKNOWN';

export type PrepareStakeSolTxResponse =
    | {
          success: true;
          txShim: TransactionShim;
          solanaTxMeta: SolanaTxMeta;
      }
    | {
          success: false;
          errorCode: PrepareStakeSolTxErrorCode;
          errorMessage: string;
      };

export type EstimatedFee = {
    success: boolean;
    payload?: Fee;
};

export interface RpcConfig {
    rpc?: ClusterUrl;
    userAgent?: string;
}

export interface SolNetworkConfig {
    network: Network;
}

export type StakeResponse = {
    stakeTx:
        | (TransactionMessage &
              TransactionMessageWithFeePayer &
              TransactionMessageWithBlockhashLifetime)
        | (Transaction & TransactionWithinSizeLimit & TransactionWithLifetime);
    stakeAccount: Address;
    txMeta: SolanaTxMeta;
};

export type Delegations = Array<Account<StakeStateAccount, Address>>;

export type UnstakeResponse = {
    unstakeTx: TransactionMessage &
        TransactionMessageWithFeePayer &
        TransactionMessageWithBlockhashLifetime;
    unstakeAmount: bigint;
    txMeta: SolanaTxMeta;
};

export type Connection = RpcFromTransport<
    SolanaRpcApiFromTransport<RpcTransportFromClusterUrl<ClusterUrl>>,
    RpcTransportFromClusterUrl<ClusterUrl>
>;

export type ClaimResponse = {
    claimTx: TransactionMessage &
        TransactionMessageWithFeePayer &
        TransactionMessageWithBlockhashLifetime;
    totalClaimAmount: bigint;
    txMeta: SolanaTxMeta;
};

export type Params<Blockhash> = {
    computeUnitPrice?: bigint;
    computeUnitLimit?: number;
    epoch?: bigint;
    finalLatestBlockhash?: {
        /** a Hash as base-58 encoded string */
        blockhash: Blockhash;
        /** last block height at which the blockhash will be valid */
        lastValidBlockHeight: bigint;
    };
};

export interface ClaimParams<T> {
    connection: Connection;
    sender: string;
    params?: T;
    /** The vote accounts whose stake accounts the transaction may take; the Everstake ones by default. */
    voteAccounts?: readonly string[];
}

export interface UnstakeParams<T> extends ClaimParams<T> {
    lamports: bigint;
    source: string;
}

export interface StakeParams<T> extends Omit<UnstakeParams<T>, 'voteAccounts'> {
    validator: Address;
}
