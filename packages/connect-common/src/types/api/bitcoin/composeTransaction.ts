import type { Address as AccountAddress, Utxo as AccountUtxo } from '@trezor/blockchain-link-types';
import type { MessagesSchema as PROTO } from '@trezor/protobuf';
import type {
    ComposeInput as ComposeInputBase,
    ComposeOutput as ComposeOutputBase,
    ComposeResultError as ComposeResultErrorBase,
    ComposeResultFinal as ComposeResultFinalBase,
    ComposeResultNonFinal as ComposeResultNonFinalBase,
} from '@trezor/utxo-lib';

import type { ComposeParams } from './common';
import type { Params, Response } from '../../params';

// @trezor/utxo-lib `composeTx` ComposeInput required fields intersects AccountUtxo
export type ComposeUtxo = AccountUtxo & Partial<ComposeInputBase>;

// Composing reads only these fields, so a full AccountAddress from getAccountInfo fits as well.
export type ComposeChangeAddress = Pick<AccountAddress, 'address' | 'path'>;

export type PrecomposeParams = ComposeParams & {
    path: string;
    utxo: ComposeUtxo[];
    changeAddress?: ComposeChangeAddress;
    feeLevels: { feePerUnit: string }[];
    /**
     * See `ComposeRequest.consolidateSpentAddresses` in @trezor/utxo-lib. Not on `ComposeParams`,
     * which sendTransaction shares without forwarding it.
     */
    consolidateSpentAddresses?: boolean;
};

// @trezor/utxo-lib `composeTx` transaction.input (ComposeInput) response intersects AccountUtxo
export type ComposedInputs = AccountUtxo & ComposeInputBase;

// @trezor/connect api returns additional errors
export type ComposeResultError =
    | ComposeResultErrorBase
    | {
          type: 'error';
          error: 'ADDRESSES-NOT-SET';
      };

export type ComposeResultFinal = ComposeResultFinalBase<
    ComposedInputs,
    ComposeOutputBase,
    ComposeChangeAddress
>;

export type ComposeResultNonFinal = ComposeResultNonFinalBase<ComposedInputs>;

export type ComposeResult = ComposeResultError | ComposeResultNonFinal | ComposeResultFinal;

export type PrecomposeResultError = ComposeResultError;

export type PrecomposeResultNonFinal = Omit<ComposeResultNonFinal, 'inputs'> & {
    inputs: PROTO.TxInputType[];
};

export type PrecomposeResultFinal = Omit<ComposeResultFinal, 'inputs' | 'outputs'> & {
    inputs: PROTO.TxInputType[];
    outputs: PROTO.TxOutputType[];
};

export type PrecomposedResult =
    PrecomposeResultError | PrecomposeResultNonFinal | PrecomposeResultFinal;

export declare function composeTransaction(
    params: Params<PrecomposeParams>,
): Response<PrecomposedResult[]>;
