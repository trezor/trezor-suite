import type { AccountAddresses, BlockbookTransaction } from '@trezor/blockchain-link-types';
import { MessagesSchema as PROTO } from '@trezor/protobuf';
import type { Static } from '@trezor/schema-utils';
import { Type } from '@trezor/schema-utils';
import type {
    ComposeOutput as ComposeOutputBase,
    TransactionInputOutputSortingStrategy,
} from '@trezor/utxo-lib';

import { type CoinSymbol, CoinSymbolParam } from '../../coinInfo';
import type { ProtoWithDerivationPath } from '../../params';
import { DerivationPath } from '../../params';
import type { WarddSession } from '../ward/warddSession';

// signMessage

export type SignMessage = Static<typeof SignMessage>;
export const SignMessage = Type.Object({
    path: DerivationPath,
    coin: Type.Optional(CoinSymbolParam()),
    message: Type.String(),
    hex: Type.Optional(Type.Boolean()),
    no_script_type: Type.Optional(Type.Boolean()),
    scriptType: Type.Optional(PROTO.InternalInputScriptType),
});

// signTransaction

// based on PROTO.TransactionType, with required fields
export type RefTransaction =
    | {
          hash: string;
          version: number;
          inputs: PROTO.PrevInput[];
          bin_outputs: PROTO.TxOutputBinType[];
          outputs?: never;
          lock_time: number;
          extra_data?: string;
          expiry?: number;
          overwintered?: boolean;
          version_group_id?: number;
          timestamp?: number;
          branch_id?: number;
      }
    | {
          hash: string;
          version: number;
          inputs: PROTO.TxInput[];
          bin_outputs?: never;
          outputs: PROTO.TxOutputType[];
          lock_time: number;
          extra_data?: string;
          expiry?: number;
          overwintered?: boolean;
          version_group_id?: number;
          timestamp?: number;
          branch_id?: number;
      };

// based on PROTO.SignTx, only optional fields
export interface TransactionOptions {
    version?: number;
    lock_time?: number;
    expiry?: number;
    overwintered?: boolean;
    version_group_id?: number;
    timestamp?: number;
    branch_id?: number;
    amount_unit?: PROTO.AmountUnit;
    serialize?: boolean;
    coinjoin_request?: PROTO.CoinJoinRequest;
    chunkify?: boolean;
}

export interface PaymentRequest extends Omit<PROTO.PaymentRequest, 'amount'> {
    /**
     * Decimal string of the SLIP-24 send amount in the smallest unit (e.g. satoshis).
     * Encoded internally to a little-endian byte string of length determined by the coin.
     */
    amount?: string;
}

export type RawTransaction = { txid: string; hex: string };

export interface SignTransaction {
    inputs: ProtoWithDerivationPath<PROTO.TxInputType>[];
    outputs: ProtoWithDerivationPath<PROTO.TxOutputType>[];
    paymentRequests?: PaymentRequest[];
    refTxs?: RefTransaction[];
    account?: {
        addresses?: AccountAddresses;
        transactions?: RawTransaction[]; // refTxs in different format. see refTxs/validateReferencedTransactions
    };
    coin: CoinSymbol;
    identity?: string;
    locktime?: number;
    timestamp?: number;
    version?: number;
    expiry?: number;
    overwintered?: boolean;
    versionGroupId?: number;
    branchId?: number;
    push?: boolean;
    preauthorized?: boolean;
    amountUnit?: PROTO.AmountUnit;
    unlockPath?: PROTO.UnlockPath;
    serialize?: boolean;
    coinjoinRequest?: PROTO.CoinJoinRequest;
    chunkify?: boolean;
    /**
     * Used only when an output carries contact fields: the session is synced through this wardd
     * first, and the device's lookups of the contact's name are answered from it. Signing goes on
     * without the name whenever wardd is unreachable, refuses or is late.
     */
    wardd?: WarddSession;
}

export type SignedTransaction = {
    signatures: string[];
    serializedTx: string;
    witnesses?: (string | undefined)[];
    txid?: string;
    signedTransaction?: BlockbookTransaction;
};

// verifyMessage

export type VerifyMessage = Static<typeof VerifyMessage>;
export const VerifyMessage = Type.Object({
    address: Type.String(),
    signature: Type.String(),
    message: Type.String(),
    coin: CoinSymbolParam(),
    hex: Type.Optional(Type.Boolean()),
});

// composeTransaction

// for convenience ComposeOutput `type: "payment"` field is not required by @trezor/connect api
type ComposeOutputPayment = Omit<Extract<ComposeOutputBase, { type: 'payment' }>, 'type'> & {
    type?: 'payment';
};

export type ComposeOutput = Exclude<ComposeOutputBase, { type: 'payment' }> | ComposeOutputPayment;

export type ComposeParams = {
    outputs: ComposeOutput[];
    coin: CoinSymbol;
    sequence?: number;
    baseFee?: number;
    sortingStrategy?: TransactionInputOutputSortingStrategy;
};
